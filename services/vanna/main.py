"""
Vanna AI Service - Natural Language to SQL
FastAPI server for converting natural language queries to SQL using Groq LLM
"""

import hmac
import os
from typing import List, Dict, Any, Optional
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from dotenv import load_dotenv
import logging

from vanna_service import VannaService

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

IS_DEVELOPMENT = os.getenv("ENVIRONMENT", "production").lower() == "development"

# Initialize FastAPI app. The interactive docs are a local tool only: in
# production they would hand anyone a ready-made form for spending Groq quota.
app = FastAPI(
    title="Vanna AI Service",
    description="Natural Language to SQL conversion using Groq and Vanna AI",
    version="1.0.0",
    docs_url="/docs" if IS_DEVELOPMENT else None,
    redoc_url=None,
    openapi_url="/openapi.json" if IS_DEVELOPMENT else None,
)

# No CORS middleware: browsers never call this service. Only the Express API
# does, server to server, and it proves itself with the shared key below.


def require_internal_key(x_internal_key: Optional[str] = Header(None)):
    """Reject requests that do not carry the key shared with the Express API"""
    expected = os.getenv("VANNA_INTERNAL_KEY", "")
    if not expected:
        if IS_DEVELOPMENT:
            return
        # Fail closed: a missing key in production must not open the service
        logger.error("VANNA_INTERNAL_KEY is not set; refusing /ask requests")
        raise HTTPException(status_code=503, detail="Service not configured")
    if not hmac.compare_digest(x_internal_key or "", expected):
        raise HTTPException(status_code=401, detail="Unauthorized")


# Initialize Vanna Service
vanna_service: Optional[VannaService] = None


@app.on_event("startup")
async def startup_event():
    """Initialize Vanna service on startup"""
    global vanna_service
    try:
        groq_api_key = os.getenv("GROQ_API_KEY")
        database_url = os.getenv("DATABASE_URL")
        
        if not groq_api_key:
            raise ValueError("GROQ_API_KEY not found in environment variables")
        if not database_url:
            raise ValueError("DATABASE_URL not found in environment variables")
        
        vanna_service = VannaService(groq_api_key, database_url)
        await vanna_service.initialize()
        logger.info("✅ Vanna AI Service initialized successfully")
    except Exception as e:
        logger.error(f"❌ Failed to initialize Vanna service: {str(e)}")
        raise


# Request/Response Models
class AskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=500)
    
    class Config:
        json_schema_extra = {
            "example": {
                "question": "What is the total spend for the last 3 months?"
            }
        }


class AskResponse(BaseModel):
    question: str
    sql: str
    results: List[Dict[str, Any]]
    success: bool
    error: Optional[str] = None
    
    class Config:
        json_schema_extra = {
            "example": {
                "question": "What is the total spend for the last 3 months?",
                "sql": "SELECT SUM(total_amount) as total_spend FROM invoices WHERE invoice_date >= CURRENT_DATE - INTERVAL '3 months'",
                "results": [{"total_spend": 125000.50}],
                "success": True,
                "error": None
            }
        }




# API Endpoints
@app.get("/")
async def root():
    """Health check and API info"""
    return {
        "service": "Vanna AI Service",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "/ask": "Convert natural language to SQL and execute (internal key required)",
            "/health": "Health check"
        }
    }


@app.get("/health")
async def health_check():
    """Detailed health check"""
    if vanna_service is None:
        raise HTTPException(status_code=503, detail="Vanna service not initialized")
    
    return {
        "status": "healthy",
        "database_connected": vanna_service.is_connected(),
        "model": vanna_service.model,
        "timestamp": None
    }


@app.post("/ask", response_model=AskResponse, dependencies=[Depends(require_internal_key)])
async def ask_question(request: AskRequest):
    """
    Convert natural language question to SQL and execute it
    
    - **question**: Natural language question about the data
    - Returns SQL query and execution results
    """
    if vanna_service is None:
        raise HTTPException(status_code=503, detail="Vanna service not initialized")
    
    try:
        logger.info(f"Processing question: {request.question}")
        
        # Generate SQL and execute
        result = await vanna_service.ask(request.question)
        
        logger.info(f"Query executed successfully. Rows returned: {len(result.get('results', []))}")
        
        return AskResponse(
            question=request.question,
            sql=result["sql"],
            results=result["results"],
            success=True,
            error=None
        )
    
    except ValueError as e:
        # Raised by the read-only guard with a message meant for the visitor
        logger.warning(f"Question rejected: {str(e)}")
        return AskResponse(question=request.question, sql="", results=[], success=False, error=str(e))
    except Exception as e:
        # Database and LLM errors stay in the log: they can reveal internals
        logger.error(f"Error processing question: {str(e)}")
        return AskResponse(
            question=request.question,
            sql="",
            results=[],
            success=False,
            error="I couldn't answer that question. Try rephrasing it."
        )


if __name__ == "__main__":
    import uvicorn
    
    port = int(os.getenv("PORT", 8000))
    host = os.getenv("HOST", "0.0.0.0")
    
    uvicorn.run(
        "main:app",
        host=host,
        port=port,
        reload=False,  # Disabled to prevent constant restarts
        log_level="info"
    )
