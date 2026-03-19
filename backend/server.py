from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import tempfile
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import io
import pandas as pd
from numbers_parser import Document as NumbersDocument
import openpyxl
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

class Category(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    color: str = "#1A3C34"
    icon: str = "Wallet"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CategoryCreate(BaseModel):
    name: str
    color: Optional[str] = "#1A3C34"
    icon: Optional[str] = "Wallet"

class Transaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    date: str
    vendor: str
    category: Optional[str] = "Uncategorized"
    amount: float
    type: str
    remarks: str
    balance: float
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TransactionUpdate(BaseModel):
    category: Optional[str] = None
    learn_mapping: Optional[bool] = False
    override_once: Optional[bool] = False

class VendorCategoryMapping(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    vendor: str
    category: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AnalyticsResponse(BaseModel):
    category_breakdown: List[Dict[str, Any]]
    monthly_trends: List[Dict[str, Any]]
    top_vendors: List[Dict[str, Any]]
    total_expenses: float
    total_transactions: int

@api_router.get("/vendor-mapping/{vendor}")
async def get_vendor_mapping(vendor: str):
    """Check if a vendor has a learned category mapping"""
    mapping = await db.vendor_mappings.find_one({"vendor": vendor}, {"_id": 0})
    if mapping:
        return {"has_mapping": True, "category": mapping.get('category')}
    return {"has_mapping": False, "category": None}

@api_router.get("/categories/suggestions")
async def get_category_suggestions():
    """Get predefined category suggestions (sorted alphabetically, with income and expense categories)"""
    
    # Expense categories
    expense_categories = [
        {"name": "Beauty", "icon": "Smile", "color": "#E07A5F", "type": "expense"},
        {"name": "Bills & Fees", "icon": "FileText", "color": "#D4A373", "type": "expense"},
        {"name": "Communication", "icon": "Phone", "color": "#1A3C34", "type": "expense"},
        {"name": "Dine Out", "icon": "Coffee", "color": "#D4A373", "type": "expense"},
        {"name": "Education", "icon": "BookOpen", "color": "#81B29A", "type": "expense"},
        {"name": "Entertainment", "icon": "Film", "color": "#D4A373", "type": "expense"},
        {"name": "Food & Dining", "icon": "Utensils", "color": "#E07A5F", "type": "expense"},
        {"name": "Gift", "icon": "Gift", "color": "#E07A5F", "type": "expense"},
        {"name": "Groceries", "icon": "ShoppingBasket", "color": "#9CAF88", "type": "expense"},
        {"name": "Gym", "icon": "Dumbbell", "color": "#1A3C34", "type": "expense"},
        {"name": "Health & Fitness", "icon": "Heart", "color": "#81B29A", "type": "expense"},
        {"name": "House Maintenance", "icon": "Home", "color": "#9CAF88", "type": "expense"},
        {"name": "Household", "icon": "Home", "color": "#D4A373", "type": "expense"},
        {"name": "Iron", "icon": "Shirt", "color": "#9CAF88", "type": "expense"},
        {"name": "Maid Salary", "icon": "Users", "color": "#81B29A", "type": "expense"},
        {"name": "Medicine", "icon": "Pill", "color": "#E07A5F", "type": "expense"},
        {"name": "Non Veg", "icon": "Beef", "color": "#E07A5F", "type": "expense"},
        {"name": "Personal Care", "icon": "Sparkles", "color": "#F4A261", "type": "expense"},
        {"name": "Petrol", "icon": "Fuel", "color": "#F4A261", "type": "expense"},
        {"name": "Shopping", "icon": "ShoppingBag", "color": "#E07A5F", "type": "expense"},
        {"name": "Social", "icon": "Users", "color": "#D4A373", "type": "expense"},
        {"name": "Temple", "icon": "Church", "color": "#D4A373", "type": "expense"},
        {"name": "Transportation", "icon": "Car", "color": "#81B29A", "type": "expense"},
        {"name": "Travel", "icon": "Plane", "color": "#9CAF88", "type": "expense"},
        {"name": "Tuition", "icon": "GraduationCap", "color": "#1A3C34", "type": "expense"},
        {"name": "Utilities", "icon": "Zap", "color": "#9CAF88", "type": "expense"},
    ]
    
    # Income categories
    income_categories = [
        {"name": "Salary", "icon": "Wallet", "color": "#D4A373", "type": "income"},
        {"name": "Freelance Income", "icon": "Briefcase", "color": "#81B29A", "type": "income"},
        {"name": "Investment Returns", "icon": "TrendingUp", "color": "#9CAF88", "type": "income"},
        {"name": "Gift Received", "icon": "Gift", "color": "#D4A373", "type": "income"},
        {"name": "Refund", "icon": "RotateCcw", "color": "#81B29A", "type": "income"},
        {"name": "Bonus", "icon": "Award", "color": "#D4A373", "type": "income"},
        {"name": "Rental Income", "icon": "Home", "color": "#9CAF88", "type": "income"},
    ]
    
    # Get custom categories from database
    custom_categories = await db.custom_categories.find({}, {"_id": 0}).to_list(100)
    custom_cats_sorted = sorted(custom_categories, key=lambda x: x['name'])
    
    # Combine all categories
    all_categories = expense_categories + income_categories + custom_cats_sorted
    all_categories.append({"name": "Others", "icon": "MoreHorizontal", "color": "#64748B", "type": "both"})
    
    return all_categories

@api_router.post("/categories/custom")
async def create_custom_category(name: str, icon: str = "Tag", color: str = "#1A3C34"):
    """Create a new custom category"""
    # Check if category already exists in custom categories
    existing = await db.custom_categories.find_one({"name": name}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Category already exists")
    
    category = {
        "name": name,
        "icon": icon,
        "color": color
    }
    
    await db.custom_categories.insert_one(category)
    return {"message": "Custom category created successfully", "category": {"name": name, "icon": icon, "color": color}}

@api_router.get("/")
async def root():
    return {"message": "ZenFinance API"}

@api_router.post("/upload")
async def upload_statement(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        filename = file.filename.lower()
        
        transactions = []
        
        if filename.endswith('.numbers'):
            transactions = parse_numbers_file(contents)
        elif filename.endswith('.csv'):
            transactions = parse_csv_file(contents)
        elif filename.endswith(('.xlsx', '.xls')):
            transactions = parse_excel_file(contents)
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format. Please upload .numbers, .csv, or .xlsx file.")
        
        if not transactions:
            raise HTTPException(status_code=400, detail="No transactions found in the file.")
        
        # Apply learned vendor-category mappings
        for txn in transactions:
            vendor = txn.get('vendor')
            if vendor:
                mapping = await db.vendor_mappings.find_one({"vendor": vendor}, {"_id": 0})
                if mapping:
                    txn['category'] = mapping.get('category', 'Uncategorized')
        
        inserted_count = 0
        skipped_count = 0
        
        for txn in transactions:
            # Check if transaction already exists (by date, vendor, amount)
            existing = await db.transactions.find_one({
                "date": txn['date'],
                "vendor": txn['vendor'],
                "amount": txn['amount']
            })
            
            if existing:
                skipped_count += 1
                continue
            
            txn_obj = Transaction(**txn)
            doc = txn_obj.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            await db.transactions.insert_one(doc)
            inserted_count += 1
        
        return {
            "message": "File uploaded successfully",
            "transactions_count": inserted_count,
            "skipped_duplicates": skipped_count,
            "filename": file.filename
        }
    
    except Exception as e:
        logging.error(f"Error uploading file: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

def parse_numbers_file(contents: bytes) -> List[dict]:
    try:
        import tempfile
        import os
        
        # Create temporary file since numbers_parser requires a file path
        with tempfile.NamedTemporaryFile(suffix='.numbers', delete=False) as tmp_file:
            tmp_file.write(contents)
            tmp_path = tmp_file.name
        
        try:
            doc = NumbersDocument(tmp_path)
            sheet = doc.sheets[0]
            table = sheet.tables[0]
            
            transactions = []
            header_row = None
            
            for row in range(table.num_rows):
                row_data = []
                for col in range(table.num_cols):
                    try:
                        cell = table.cell(row, col)
                        row_data.append(str(cell.value) if cell.value is not None else '')
                    except:
                        row_data.append('')
                
                if 'Transaction Date' in row_data:
                    header_row = row
                    continue
                
                if header_row is not None and row > header_row:
                    if len(row_data) >= 8 and row_data[2]:
                        vendor = extract_vendor_name(row_data[5])
                        withdrawal_amount = float(row_data[6]) if row_data[6] and row_data[6] != '0.00' else 0.0
                        deposit_amount = float(row_data[7]) if row_data[7] and row_data[7] != '0.00' else 0.0
                        
                        # Handle expenses (withdrawals)
                        if withdrawal_amount > 0:
                            transactions.append({
                                'date': row_data[2],
                                'vendor': vendor,
                                'category': 'Uncategorized',
                                'amount': withdrawal_amount,
                                'type': 'expense',
                                'remarks': row_data[5],
                                'balance': float(row_data[8]) if row_data[8] else 0.0
                            })
                        
                        # Handle income (deposits)
                        elif deposit_amount > 0:
                            transactions.append({
                                'date': row_data[2],
                                'vendor': vendor,
                                'category': 'Uncategorized Income',
                                'amount': deposit_amount,
                                'type': 'income',
                                'remarks': row_data[5],
                                'balance': float(row_data[8]) if row_data[8] else 0.0
                            })
            
            return transactions
        finally:
            # Clean up temporary file
            try:
                if 'tmp_path' in locals():
                    os.unlink(tmp_path)
            except:
                pass
                
    except Exception as e:
        logging.error(f"Error parsing .numbers file: {str(e)}")
        raise HTTPException(status_code=400, detail=f"Error parsing .numbers file: {str(e)}")

def parse_csv_file(contents: bytes) -> List[dict]:
    try:
        df = pd.read_csv(io.BytesIO(contents))
        transactions = []
        
        for _, row in df.iterrows():
            if pd.notna(row.get('Transaction Date')):
                vendor = extract_vendor_name(str(row.get('Transaction Remarks', '')))
                amount = float(row.get('Withdrawal Amount(INR)', 0))
                
                if amount > 0:
                    transactions.append({
                        'date': str(row.get('Transaction Date', '')),
                        'vendor': vendor,
                        'category': 'Uncategorized',
                        'amount': amount,
                        'type': 'expense',
                        'remarks': str(row.get('Transaction Remarks', '')),
                        'balance': float(row.get('Balance(INR)', 0))
                    })
        
        return transactions
    except Exception as e:
        logging.error(f"Error parsing CSV file: {str(e)}")
        raise HTTPException(status_code=400, detail=f"Error parsing CSV file: {str(e)}")

def parse_excel_file(contents: bytes) -> List[dict]:
    try:
        df = pd.read_excel(io.BytesIO(contents))
        transactions = []
        
        for _, row in df.iterrows():
            if pd.notna(row.get('Transaction Date')):
                vendor = extract_vendor_name(str(row.get('Transaction Remarks', '')))
                amount = float(row.get('Withdrawal Amount(INR)', 0))
                
                if amount > 0:
                    transactions.append({
                        'date': str(row.get('Transaction Date', '')),
                        'vendor': vendor,
                        'category': 'Uncategorized',
                        'amount': amount,
                        'type': 'expense',
                        'remarks': str(row.get('Transaction Remarks', '')),
                        'balance': float(row.get('Balance(INR)', 0))
                    })
        
        return transactions
    except Exception as e:
        logging.error(f"Error parsing Excel file: {str(e)}")
        raise HTTPException(status_code=400, detail=f"Error parsing Excel file: {str(e)}")

def extract_vendor_name(remarks: str) -> str:
    if 'UPI/' in remarks:
        parts = remarks.split('/')
        if len(parts) > 1:
            return parts[1].strip()
    return remarks[:50]

@api_router.post("/categorize")
async def categorize_transactions():
    try:
        transactions = await db.transactions.find({"category": "Uncategorized"}, {"_id": 0}).to_list(1000)
        
        if not transactions:
            return {"message": "No uncategorized transactions found", "categorized_count": 0}
        
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        chat = LlmChat(
            api_key=api_key,
            session_id="categorize-" + str(uuid.uuid4()),
            system_message="You are a financial categorization expert. Categorize expenses into these categories: Food & Dining, Groceries, Shopping, Transportation, Utilities, Entertainment, Health & Fitness, Travel, Bills & Fees, Personal Care, Education, Others. Return only a JSON array with format: [{\"vendor\": \"vendor_name\", \"category\": \"category_name\"}]"
        ).with_model("openai", "gpt-5.2")
        
        vendor_list = []
        for txn in transactions[:20]:
            vendor_list.append(f"Vendor: {txn['vendor']}, Remarks: {txn['remarks']}")
        
        prompt = f"Categorize these vendors:\n" + "\n".join(vendor_list)
        user_message = UserMessage(text=prompt)
        
        response = await chat.send_message(user_message)
        
        try:
            json_match = re.search(r'\[.*\]', response, re.DOTALL)
            if json_match:
                categories_data = json.loads(json_match.group())
            else:
                categories_data = json.loads(response)
        except:
            categories_data = []
        
        categorized_count = 0
        for item in categories_data:
            vendor = item.get('vendor', '')
            category = item.get('category', 'Others')
            
            result = await db.transactions.update_many(
                {"vendor": vendor, "category": "Uncategorized"},
                {"$set": {"category": category}}
            )
            categorized_count += result.modified_count
        
        return {
            "message": "Transactions categorized successfully",
            "categorized_count": categorized_count
        }
    
    except Exception as e:
        logging.error(f"Error categorizing transactions: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(
    category: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    limit: int = Query(1000, le=5000)
):
    query = {}
    if category:
        query["category"] = category
    
    # Date range filtering
    if start_date or end_date:
        date_query = {}
        if start_date:
            date_query["$gte"] = start_date
        if end_date:
            date_query["$lte"] = end_date
        query["date"] = date_query
    
    transactions = await db.transactions.find(query, {"_id": 0}).sort("date", -1).limit(limit).to_list(limit)
    
    for txn in transactions:
        if isinstance(txn.get('created_at'), str):
            txn['created_at'] = datetime.fromisoformat(txn['created_at'])
    
    return transactions

@api_router.put("/transactions/{transaction_id}")
async def update_transaction(transaction_id: str, update: TransactionUpdate):
    update_data = {k: v for k, v in update.model_dump().items() if v is not None and k not in ['learn_mapping', 'override_once']}
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    # Get the transaction first
    transaction = await db.transactions.find_one({"id": transaction_id}, {"_id": 0})
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    vendor = transaction.get('vendor')
    
    # Update the transaction
    result = await db.transactions.update_one(
        {"id": transaction_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    # Handle override_once: Just update this transaction, don't touch mappings
    if update.override_once and update.category and vendor:
        # Do nothing with mappings - just the transaction is updated above
        return {"message": "Transaction updated (one-time override)"}
    
    # Handle learn_mapping: Save/update the vendor-category mapping
    if update.learn_mapping and update.category and vendor:
        # Check if mapping already exists
        existing_mapping = await db.vendor_mappings.find_one({"vendor": vendor})
        
        if existing_mapping:
            # Update existing mapping (permanent override)
            await db.vendor_mappings.update_one(
                {"vendor": vendor},
                {"$set": {
                    "category": update.category,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
        else:
            # Create new mapping
            mapping = VendorCategoryMapping(
                vendor=vendor,
                category=update.category
            )
            doc = mapping.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            doc['updated_at'] = doc['updated_at'].isoformat()
            await db.vendor_mappings.insert_one(doc)
        
        # Apply this category to all transactions with the same vendor
        await db.transactions.update_many(
            {"vendor": vendor},
            {"$set": {"category": update.category}}
        )
        
        return {"message": "Transaction updated and learned (all transactions from this vendor updated)"}
    
    return {"message": "Transaction updated successfully"}

@api_router.delete("/transactions/{transaction_id}")
async def delete_transaction(transaction_id: str):
    result = await db.transactions.delete_one({"id": transaction_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    return {"message": "Transaction deleted successfully"}

@api_router.get("/analytics/comparison")
async def get_analytics_comparison(
    period: str = Query("month", enum=["week", "month"]),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None)
):
    """Get period-over-period comparison analytics"""
    try:
        from datetime import datetime as dt, timedelta
        
        # If no dates provided, use current period
        if not end_date:
            end_date = dt.now().strftime("%d/%m/%Y")
        
        if not start_date:
            if period == "month":
                start_dt = dt.now() - timedelta(days=60)  # Last 2 months for comparison
            else:  # week
                start_dt = dt.now() - timedelta(days=14)  # Last 2 weeks for comparison
            start_date = start_dt.strftime("%d/%m/%Y")
        
        # Fetch all transactions in range
        transactions = await db.transactions.find({}, {"_id": 0}).to_list(10000)
        
        if not transactions:
            return {
                "current_period": {"total": 0, "transactions": 0, "avg_per_transaction": 0},
                "previous_period": {"total": 0, "transactions": 0, "avg_per_transaction": 0},
                "comparison": {"change_amount": 0, "change_percentage": 0, "trend": "neutral"}
            }
        
        # Parse dates and group by period
        def parse_date(date_str):
            try:
                parts = date_str.split('/')
                if len(parts) == 3:
                    return dt(int(parts[2]), int(parts[1]), int(parts[0]))
            except:
                pass
            return None
        
        current_date = dt.now()
        
        if period == "month":
            current_start = current_date.replace(day=1)
            previous_start = (current_start - timedelta(days=1)).replace(day=1)
            previous_end = current_start - timedelta(days=1)
        else:  # week
            current_start = current_date - timedelta(days=current_date.weekday())
            previous_start = current_start - timedelta(days=7)
            previous_end = current_start - timedelta(days=1)
        
        current_total = 0
        current_count = 0
        previous_total = 0
        previous_count = 0
        
        for txn in transactions:
            if txn.get('type') != 'expense':
                continue
                
            txn_date = parse_date(txn.get('date', ''))
            if not txn_date:
                continue
            
            amount = txn.get('amount', 0)
            
            if txn_date >= current_start and txn_date <= current_date:
                current_total += amount
                current_count += 1
            elif txn_date >= previous_start and txn_date <= previous_end:
                previous_total += amount
                previous_count += 1
        
        current_avg = current_total / current_count if current_count > 0 else 0
        previous_avg = previous_total / previous_count if previous_count > 0 else 0
        
        change_amount = current_total - previous_total
        change_percentage = ((change_amount / previous_total) * 100) if previous_total > 0 else 0
        
        trend = "up" if change_amount > 0 else ("down" if change_amount < 0 else "neutral")
        
        return {
            "current_period": {
                "total": round(current_total, 2),
                "transactions": current_count,
                "avg_per_transaction": round(current_avg, 2),
                "period_name": f"This {period.title()}"
            },
            "previous_period": {
                "total": round(previous_total, 2),
                "transactions": previous_count,
                "avg_per_transaction": round(previous_avg, 2),
                "period_name": f"Last {period.title()}"
            },
            "comparison": {
                "change_amount": round(change_amount, 2),
                "change_percentage": round(change_percentage, 1),
                "trend": trend
            }
        }
    
    except Exception as e:
        logging.error(f"Error getting comparison analytics: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/analytics")
async def get_analytics():
    try:
        transactions = await db.transactions.find({}, {"_id": 0}).to_list(10000)
        
        if not transactions:
            return {
                "category_breakdown": [],
                "monthly_trends": [],
                "top_vendors": [],
                "total_expenses": 0,
                "total_transactions": 0
            }
        
        category_map = {}
        vendor_map = {}
        monthly_map = {}
        total_expenses = 0
        
        for txn in transactions:
            category = txn.get('category', 'Uncategorized')
            vendor = txn.get('vendor', 'Unknown')
            amount = txn.get('amount', 0)
            date_str = txn.get('date', '')
            
            category_map[category] = category_map.get(category, 0) + amount
            vendor_map[vendor] = vendor_map.get(vendor, 0) + amount
            
            try:
                if '/' in date_str:
                    parts = date_str.split('/')
                    if len(parts) == 3:
                        month_key = f"{parts[1]}/{parts[2]}"
                        monthly_map[month_key] = monthly_map.get(month_key, 0) + amount
            except:
                pass
            
            total_expenses += amount
        
        category_breakdown = [
            {"name": cat, "value": round(amt, 2)}
            for cat, amt in sorted(category_map.items(), key=lambda x: x[1], reverse=True)
        ]
        
        top_vendors = [
            {"name": vendor, "amount": round(amt, 2)}
            for vendor, amt in sorted(vendor_map.items(), key=lambda x: x[1], reverse=True)[:10]
        ]
        
        monthly_trends = [
            {"month": month, "amount": round(amt, 2)}
            for month, amt in sorted(monthly_map.items())
        ]
        
        return {
            "category_breakdown": category_breakdown,
            "monthly_trends": monthly_trends,
            "top_vendors": top_vendors,
            "total_expenses": round(total_expenses, 2),
            "total_transactions": len(transactions)
        }
    
    except Exception as e:
        logging.error(f"Error getting analytics: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/categories", response_model=List[Category])
async def get_categories():
    categories = await db.categories.find({}, {"_id": 0}).to_list(100)
    
    for cat in categories:
        if isinstance(cat.get('created_at'), str):
            cat['created_at'] = datetime.fromisoformat(cat['created_at'])
    
    return categories

@api_router.post("/categories", response_model=Category)
async def create_category(category: CategoryCreate):
    cat_obj = Category(**category.model_dump())
    doc = cat_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.categories.insert_one(doc)
    return cat_obj

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()