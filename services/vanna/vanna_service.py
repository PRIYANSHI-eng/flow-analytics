"""
Vanna Service Implementation
Handles Groq LLM integration and SQL generation/execution
"""

import os
from typing import List, Dict, Any
import httpx
import psycopg2
from psycopg2.extras import RealDictCursor
import logging

logger = logging.getLogger(__name__)

DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b"
MAX_RESULT_ROWS = 200


def ensure_read_only(sql: str) -> str:
    """Accept a single SELECT/WITH query and reject anything else.

    This is the first of two guards: execute_sql also runs the query in a
    read-only transaction, which blocks writes hidden inside a WITH clause.
    """
    cleaned = sql.strip().rstrip(";").strip()
    if not cleaned:
        raise ValueError("The model did not return a SQL query. Please rephrase the question.")
    if ";" in cleaned:
        raise ValueError("Only a single query is allowed.")
    if cleaned.split(None, 1)[0].upper() not in ("SELECT", "WITH"):
        raise ValueError("Only read-only questions about the data are allowed.")
    return cleaned


class VannaService:
    """Service class for Vanna AI operations with Groq LLM"""
    
    def __init__(self, groq_api_key: str, database_url: str):
        self.groq_api_key = groq_api_key
        self.database_url = database_url
        self.connection = None  # Initialize connection first to avoid AttributeError
        self.groq_base_url = "https://api.groq.com/openai/v1"  # Groq REST API endpoint
        # Configurable because Groq retires models (llama-3.3-70b-versatile: Aug 2026)
        self.model = os.getenv("GROQ_MODEL") or DEFAULT_GROQ_MODEL
        
        # Parse database URL
        self._parse_database_url()
    
    def _parse_database_url(self):
        """Parse PostgreSQL connection string"""
        # Format: postgresql://user:password@host:port/database
        if not self.database_url.startswith("postgresql://"):
            raise ValueError("Invalid PostgreSQL URL format")
        
        # Store for later use
        self.db_config = self.database_url
    
    def _connect(self):
        """Open a connection whose transactions are all read-only"""
        connection = psycopg2.connect(self.database_url)
        connection.set_session(readonly=True)
        return connection
    
    async def initialize(self):
        """Initialize database connection and schema"""
        try:
            logger.info("✅ Groq REST API configured")
            
            # Connect to PostgreSQL
            self.connection = self._connect()
            logger.info("✅ Connected to PostgreSQL database")
            
            # Load database schema
            await self._load_schema()
            
        except Exception as e:
            logger.error(f"❌ Failed to initialize Vanna service: {str(e)}")
            raise
    
    async def _load_schema(self):
        """Load database schema for context"""
        try:
            cursor = self.connection.cursor()
            
            # Get table information
            cursor.execute("""
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public'
                ORDER BY table_name;
            """)
            
            tables = cursor.fetchall()
            logger.info(f"Found {len(tables)} tables in database")
            
            # Store schema context for Groq prompts
            self.schema_context = self._build_schema_context()
            
            cursor.close()
            
        except Exception as e:
            logger.error(f"Error loading schema: {str(e)}")
            raise
    
    def _build_schema_context(self) -> str:
        """Build comprehensive schema description for LLM"""
        schema = """
DATABASE SCHEMA for Flow Analytics (PostgreSQL with Prisma - uses camelCase column names):

1. vendors
   - id: UUID (PK)
   - name: VARCHAR (unique, vendor name)
   - taxId: VARCHAR
   - address: TEXT
   - createdAt: TIMESTAMP
   - updatedAt: TIMESTAMP

2. customers  
   - id: UUID (PK)
   - name: VARCHAR (unique, customer name)
   - address: TEXT
   - createdAt: TIMESTAMP
   - updatedAt: TIMESTAMP

3. documents
   - id: UUID (PK)
   - externalId: VARCHAR (unique)
   - name: VARCHAR (file name)
   - fileType: VARCHAR
   - filePath: VARCHAR
   - fileSize: BIGINT
   - status: VARCHAR
   - uploadedAt: TIMESTAMP (indexed)
   - processedAt: TIMESTAMP
   - vendorId: UUID (FK -> vendors, indexed)
   - createdAt: TIMESTAMP
   - updatedAt: TIMESTAMP

4. invoices
   - id: UUID (PK)
   - invoiceCode: VARCHAR (unique)
   - documentType: VARCHAR
   - currency: VARCHAR
   - invoiceDate: TIMESTAMP (indexed)
   - deliveryDate: TIMESTAMP
   - subTotal: DECIMAL(15,2)
   - totalTax: DECIMAL(15,2)
   - totalAmount: DECIMAL(15,2)
   - vendorId: UUID (FK -> vendors, indexed)
   - customerId: UUID (FK -> customers, indexed)
   - createdAt: TIMESTAMP
   - updatedAt: TIMESTAMP

5. invoice_line_items
   - id: UUID (PK)
   - invoiceId: UUID (FK -> invoices)
   - srNo: INTEGER (line number)
   - description: TEXT
   - quantity: FLOAT
   - unitPrice: DECIMAL(15,2)
   - totalPrice: DECIMAL(15,2)
   - vatRate: VARCHAR
   - vatAmount: DECIMAL(15,2)
   - glAccount: VARCHAR (General Ledger account code)
   - buKey: VARCHAR
   - createdAt: TIMESTAMP

6. payments
   - id: UUID (PK)
   - invoiceId: UUID (FK -> invoices, unique - one payment per invoice)
   - dueDate: TIMESTAMP (indexed)
   - terms: VARCHAR
   - bankAccount: VARCHAR
   - netDays: INTEGER
   - discountPct: FLOAT
   - discountDays: INTEGER
   - discountDueDate: TIMESTAMP
   - discountedTotal: DECIMAL(15,2)
   - createdAt: TIMESTAMP
   (there is no record of whether or when an invoice was paid)

7. invoice_documents (junction table)
   - id: UUID (PK)
   - invoiceId: UUID (FK -> invoices)
   - documentId: UUID (FK -> documents)
   - createdAt: TIMESTAMP

IMPORTANT: ALL COLUMN NAMES USE camelCase (e.g., vendorId, NOT vendor_id)

COMMON QUERIES EXAMPLES:
- Total spend: SELECT SUM("totalAmount") FROM invoices
- Monthly trends: SELECT DATE_TRUNC('month', "invoiceDate") as month, SUM("totalAmount") FROM invoices GROUP BY month
- Top vendors: SELECT v.name, SUM(i."totalAmount") FROM vendors v JOIN invoices i ON v.id = i."vendorId" GROUP BY v.id, v.name ORDER BY SUM(i."totalAmount") DESC
- GL category spend: SELECT "glAccount", SUM("totalPrice") FROM invoice_line_items GROUP BY "glAccount"
- Overdue invoices: SELECT i."invoiceCode", i."totalAmount", p."dueDate" FROM invoices i JOIN payments p ON i.id = p."invoiceId" WHERE p."dueDate" < CURRENT_DATE

CRITICAL RULES:
1. Column names are camelCase - wrap them in double quotes: "vendorId", "totalAmount", "invoiceDate"
2. Table names are lowercase without quotes: invoices, vendors, customers
3. Use table aliases for readability: FROM invoices i JOIN vendors v
4. Always include appropriate JOINs for vendor/customer names
5. Dates are TIMESTAMP type, use DATE_TRUNC for grouping
6. Use CAST or :: for type conversions if needed
"""
        return schema
    
    async def generate_sql(self, question: str) -> str:
        """Generate SQL from natural language using Groq REST API"""
        try:
            # Create prompt for Groq
            prompt = f"""You are a PostgreSQL expert. Convert the following natural language question into a valid PostgreSQL query.

{self.schema_context}

QUESTION: {question}

CRITICAL INSTRUCTIONS:
1. ALL column names MUST use camelCase and be wrapped in double quotes
2. Examples: "vendorId" NOT vendor_id, "totalAmount" NOT total_amount, "invoiceDate" NOT invoice_date
3. Table names are lowercase WITHOUT quotes: invoices, vendors, customers
4. Use table aliases: FROM invoices i JOIN vendors v ON i."vendorId" = v.id

5. Write one read-only SELECT query. Never modify data.

Generate ONLY the SQL query without any explanation or formatting. The query should be executable directly.
Use proper JOINs, WHERE clauses, and GROUP BY as needed.
Return only valid PostgreSQL SQL.

SQL:"""
            
            payload = {
                "model": self.model,
                "messages": [
                    {
                        "role": "system",
                        "content": "You are a PostgreSQL expert. Generate only valid SQL queries without explanations."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                "temperature": 0.1,
                # Leaves room for the model's reasoning as well as the SQL
                "max_completion_tokens": 2048
            }
            if self.model.startswith("openai/gpt-oss"):
                payload["reasoning_effort"] = "low"
                payload["include_reasoning"] = False
            
            # Call Groq REST API using httpx
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.groq_base_url}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {self.groq_api_key}",
                        "Content-Type": "application/json"
                    },
                    json=payload,
                    timeout=30.0
                )
                
                response.raise_for_status()
                result = response.json()
            
            sql = (result["choices"][0]["message"].get("content") or "").strip()
            
            # Clean up the SQL (remove markdown formatting if present)
            sql = sql.replace("```sql", "").replace("```", "").strip()
            
            # Fix common snake_case to camelCase conversions for Prisma
            # Handle both direct column names and table.column references
            replacements = {
                'vendor_id': '"vendorId"',
                '.vendor_id': '."vendorId"',
                'customer_id': '"customerId"',
                '.customer_id': '."customerId"',
                'invoice_id': '"invoiceId"',
                '.invoice_id': '."invoiceId"',
                'document_id': '"documentId"',
                '.document_id': '."documentId"',
                'invoice_code': '"invoiceCode"',
                '.invoice_code': '."invoiceCode"',
                'invoice_date': '"invoiceDate"',
                '.invoice_date': '."invoiceDate"',
                'total_amount': '"totalAmount"',
                '.total_amount': '."totalAmount"',
                'sub_total': '"subTotal"',
                '.sub_total': '."subTotal"',
                'total_tax': '"totalTax"',
                '.total_tax': '."totalTax"',
                'total_price': '"totalPrice"',
                '.total_price': '."totalPrice"',
                'unit_price': '"unitPrice"',
                '.unit_price': '."unitPrice"',
                'gl_account': '"glAccount"',
                '.gl_account': '."glAccount"',
                'due_date': '"dueDate"',
                '.due_date': '."dueDate"',
                'payment_date': '"paymentDate"',
                '.payment_date': '."paymentDate"',
                'amount_paid': '"amountPaid"',
                '.amount_paid': '."amountPaid"',
                'payment_method': '"paymentMethod"',
                '.payment_method': '."paymentMethod"',
                'uploaded_at': '"uploadedAt"',
                '.uploaded_at': '."uploadedAt"',
                'processed_at': '"processedAt"',
                '.processed_at': '."processedAt"',
                'created_at': '"createdAt"',
                '.created_at': '."createdAt"',
                'updated_at': '"updatedAt"',
                '.updated_at': '."updatedAt"',
                'delivery_date': '"deliveryDate"',
                '.delivery_date': '."deliveryDate"',
                'document_type': '"documentType"',
                '.document_type': '."documentType"',
                'file_type': '"fileType"',
                '.file_type': '."fileType"',
                'file_path': '"filePath"',
                '.file_path': '."filePath"',
                'file_size': '"fileSize"',
                '.file_size': '."fileSize"',
                'external_id': '"externalId"',
                '.external_id': '."externalId"',
                'vat_rate': '"vatRate"',
                '.vat_rate': '."vatRate"',
                'vat_amount': '"vatAmount"',
                '.vat_amount': '."vatAmount"',
                'bu_key': '"buKey"',
                '.bu_key': '."buKey"',
                'sr_no': '"srNo"',
                '.sr_no': '."srNo"'
            }
            
            # Apply replacements
            for old, new in replacements.items():
                sql = sql.replace(old, new)
            
            logger.info(f"Generated SQL (after conversion): {sql}")
            return sql
            
        except Exception as e:
            logger.error(f"Error generating SQL: {str(e)}")
            raise
    
    def _ensure_connection(self):
        """Ensure database connection is alive, reconnect if needed"""
        try:
            if self.connection is None or self.connection.closed:
                logger.info("🔄 Reconnecting to database...")
                self.connection = self._connect()
                logger.info("✅ Database reconnected")
            else:
                # Test connection
                cursor = self.connection.cursor()
                cursor.execute("SELECT 1")
                cursor.close()
        except Exception as e:
            logger.warning(f"⚠️ Connection test failed, reconnecting: {str(e)}")
            try:
                if self.connection:
                    self.connection.close()
            except:
                pass
            self.connection = self._connect()
            logger.info("✅ Database reconnected after failure")
    
    async def execute_sql(self, sql: str) -> List[Dict[str, Any]]:
        """Execute a read-only SQL query and return results"""
        sql = ensure_read_only(sql)
        try:
            # Ensure connection is alive before executing
            self._ensure_connection()
            
            cursor = self.connection.cursor(cursor_factory=RealDictCursor)
            cursor.execute("SET LOCAL statement_timeout = '10s'")
            cursor.execute(sql)
            
            # Fetch results
            results = cursor.fetchmany(MAX_RESULT_ROWS)
            
            # Convert to list of dicts
            results_list = [dict(row) for row in results]
            
            cursor.close()
            
            logger.info(f"Query executed. Rows returned: {len(results_list)}")
            return results_list
            
        except Exception as e:
            logger.error(f"Error executing SQL: {str(e)}")
            raise
        finally:
            # End the transaction so no state carries over to the next question
            if self.connection and not self.connection.closed:
                self.connection.rollback()
    
    async def ask(self, question: str) -> Dict[str, Any]:
        """Generate SQL from question and execute it"""
        try:
            # Generate SQL
            sql = await self.generate_sql(question)
            
            # Execute SQL
            results = await self.execute_sql(sql)
            
            return {
                "sql": sql,
                "results": results
            }
            
        except Exception as e:
            logger.error(f"Error in ask: {str(e)}")
            raise
    
    def train_ddl(self, ddl: str):
        """Train with DDL statements (for future enhancement)"""
        # This can be used to update schema context dynamically
        logger.info("DDL training not yet implemented")
        pass
    
    def train_documentation(self, documentation: str):
        """Train with documentation (for future enhancement)"""
        logger.info("Documentation training not yet implemented")
        pass
    
    def train_sql(self, question: str, sql: str):
        """Train with question-SQL pairs (for future enhancement)"""
        logger.info(f"SQL training not yet implemented: {question}")
        pass
    
    def is_connected(self) -> bool:
        """Check if database connection is active"""
        try:
            if self.connection is None:
                return False
            cursor = self.connection.cursor()
            cursor.execute("SELECT 1")
            cursor.close()
            return True
        except:
            return False
    
    def __del__(self):
        """Cleanup database connection"""
        if hasattr(self, 'connection') and self.connection:
            self.connection.close()
            logger.info("Database connection closed")
