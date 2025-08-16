from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv
import bcrypt
import jwt
from datetime import datetime, timedelta
import uuid

load_dotenv()

app = FastAPI()

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB connection
MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
client = AsyncIOMotorClient(MONGO_URL)
db = client.talavarteria_db

# Security
security = HTTPBearer()
SECRET_KEY = "talavarteria_secret_key_2025"
ALGORITHM = "HS256"

# Models
class Product(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    price: float
    images: List[str] = []
    category_id: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.now)

class Category(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    parent_id: Optional[str] = None
    level: int = 1

class Admin(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    password: str

class AdminLogin(BaseModel):
    username: str
    password: str

class CartItem(BaseModel):
    product_id: str
    quantity: int = 1

# Auth functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(hours=24)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        admin = await db.admins.find_one({"username": username})
        if admin is None:
            raise HTTPException(status_code=401, detail="Admin not found")
        return admin
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Initialize default data
@app.on_event("startup")
async def startup_event():
    # Create default admin
    existing_admin = await db.admins.find_one({"username": "admin"})
    if not existing_admin:
        admin_data = {
            "id": str(uuid.uuid4()),
            "username": "admin",
            "password": hash_password("admin123")
        }
        await db.admins.insert_one(admin_data)
    
    # Create sample categories
    existing_categories = await db.categories.count_documents({})
    if existing_categories == 0:
        categories = [
            {"id": str(uuid.uuid4()), "name": "Carteras", "parent_id": None, "level": 1},
            {"id": str(uuid.uuid4()), "name": "Cinturones", "parent_id": None, "level": 1},
            {"id": str(uuid.uuid4()), "name": "Bolsos", "parent_id": None, "level": 1},
            {"id": str(uuid.uuid4()), "name": "Accesorios", "parent_id": None, "level": 1},
        ]
        await db.categories.insert_many(categories)
    
    # Create sample products
    existing_products = await db.products.count_documents({})
    if existing_products == 0:
        categories = await db.categories.find({"level": 1}).to_list(length=None)
        sample_images = [
            "https://images.unsplash.com/photo-1700583610456-effcb54819e5?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzl8MHwxfHNlYXJjaHwxfHxsZWF0aGVyJTIwY3JhZnRzfGVufDB8fHx8MTc1NTM4MDkwNnww&ixlib=rb-4.1.0&q=85",
            "https://images.unsplash.com/photo-1629958513881-a086d21383cd?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzl8MHwxfHNlYXJjaHwyfHxsZWF0aGVyJTIwY3JhZnRzfGVufDB8fHx8MTc1NTM4MDkwNnww&ixlib=rb-4.1.0&q=85",
            "https://images.unsplash.com/photo-1543331904-0369ab9e25f3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzl8MHwxfHNlYXJjaHwzfHxsZWF0aGVyJTIwY3JhZnRzfGVufDB8fHx8MTc1NTM4MDkwNnww&ixlib=rb-4.1.0&q=85",
            "https://images.unsplash.com/photo-1644258676710-ffb99d7d7a1b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzl8MHwxfHNlYXJjaHw0fHxsZWF0aGVyJTIwY3JhZnRzfGVufDB8fHx8MTc1NTM4MDkwNnww&ixlib=rb-4.1.0&q=85"
        ]
        
        products = [
            {
                "id": str(uuid.uuid4()),
                "title": "Cartera Artesanal de Cuero",
                "description": "Cartera elaborada a mano con cuero de primera calidad. Perfecta para el uso diario.",
                "price": 45.00,
                "images": [sample_images[0], sample_images[1]],
                "category_id": categories[0]["id"] if categories else None,
                "created_at": datetime.now()
            },
            {
                "id": str(uuid.uuid4()),
                "title": "Cinturón de Cuero Clásico",
                "description": "Cinturón de cuero genuino con hebilla metálica. Diseño clásico y duradero.",
                "price": 35.00,
                "images": [sample_images[2]],
                "category_id": categories[1]["id"] if len(categories) > 1 else None,
                "created_at": datetime.now()
            },
            {
                "id": str(uuid.uuid4()),
                "title": "Bolso de Cuero Premium",
                "description": "Bolso espacioso de cuero premium. Ideal para trabajo y ocasiones especiales.",
                "price": 89.00,
                "images": [sample_images[3], sample_images[0]],
                "category_id": categories[2]["id"] if len(categories) > 2 else None,
                "created_at": datetime.now()
            }
        ]
        await db.products.insert_many(products)

# Helper function to convert MongoDB documents
def serialize_doc(doc):
    if doc:
        doc.pop('_id', None)  # Remove MongoDB _id field
        return doc
    return doc

def serialize_docs(docs):
    return [serialize_doc(doc) for doc in docs]

# API Endpoints

# Public endpoints
@app.get("/api/products")
async def get_products(category_id: Optional[str] = None, limit: int = 10):
    query = {}
    if category_id:
        query["category_id"] = category_id
    
    products = await db.products.find(query).limit(limit).to_list(length=None)
    return serialize_docs(products)

@app.get("/api/products/random")
async def get_random_products(limit: int = 6):
    pipeline = [{"$sample": {"size": limit}}]
    products = await db.products.aggregate(pipeline).to_list(length=None)
    return serialize_docs(products)

@app.get("/api/products/{product_id}")
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return serialize_doc(product)

@app.get("/api/categories")
async def get_categories():
    categories = await db.categories.find({}).to_list(length=None)
    return serialize_docs(categories)

@app.get("/api/categories/tree")
async def get_categories_tree():
    categories = await db.categories.find({}).to_list(length=None)
    categories = serialize_docs(categories)
    
    # Organize into tree structure
    category_dict = {cat["id"]: cat for cat in categories}
    tree = []
    
    for category in categories:
        if category["parent_id"] is None:
            category["children"] = []
            tree.append(category)
    
    # Add children
    for category in categories:
        if category["parent_id"]:
            parent = category_dict.get(category["parent_id"])
            if parent:
                if "children" not in parent:
                    parent["children"] = []
                parent["children"].append(category)
    
    return tree

# Admin authentication
@app.post("/api/admin/login")
async def admin_login(login_data: AdminLogin):
    admin = await db.admins.find_one({"username": login_data.username})
    if not admin or not verify_password(login_data.password, admin["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token(data={"sub": admin["username"]})
    return {"access_token": access_token, "token_type": "bearer"}

# Protected admin endpoints
@app.post("/api/admin/products")
async def create_product(product: Product, admin: dict = Depends(get_current_admin)):
    product_dict = product.dict()
    await db.products.insert_one(product_dict)
    return serialize_doc(product_dict)

@app.put("/api/admin/products/{product_id}")
async def update_product(product_id: str, product: Product, admin: dict = Depends(get_current_admin)):
    product_dict = product.dict()
    result = await db.products.update_one({"id": product_id}, {"$set": product_dict})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return serialize_doc(product_dict)

@app.delete("/api/admin/products/{product_id}")
async def delete_product(product_id: str, admin: dict = Depends(get_current_admin)):
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted successfully"}

@app.post("/api/admin/categories")
async def create_category(category: Category, admin: dict = Depends(get_current_admin)):
    # Validate level
    if category.parent_id:
        parent = await db.categories.find_one({"id": category.parent_id})
        if not parent:
            raise HTTPException(status_code=404, detail="Parent category not found")
        if parent["level"] >= 4:
            raise HTTPException(status_code=400, detail="Maximum category depth reached")
        category.level = parent["level"] + 1
    
    category_dict = category.dict()
    await db.categories.insert_one(category_dict)
    return serialize_doc(category_dict)

@app.put("/api/admin/categories/{category_id}")
async def update_category(category_id: str, category: Category, admin: dict = Depends(get_current_admin)):
    category_dict = category.dict()
    result = await db.categories.update_one({"id": category_id}, {"$set": category_dict})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Category not found")
    return serialize_doc(category_dict)

@app.delete("/api/admin/categories/{category_id}")
async def delete_category(category_id: str, admin: dict = Depends(get_current_admin)):
    # Check if category has children
    children = await db.categories.find_one({"parent_id": category_id})
    if children:
        raise HTTPException(status_code=400, detail="Cannot delete category with subcategories")
    
    # Check if category has products
    products = await db.products.find_one({"category_id": category_id})
    if products:
        raise HTTPException(status_code=400, detail="Cannot delete category with products")
    
    result = await db.categories.delete_one({"id": category_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted successfully"}

@app.get("/api/admin/admins")
async def get_admins(admin: dict = Depends(get_current_admin)):
    admins = await db.admins.find({}, {"password": 0}).to_list(length=None)
    return serialize_docs(admins)

@app.post("/api/admin/admins")
async def create_admin(new_admin: Admin, admin: dict = Depends(get_current_admin)):
    # Check if username exists
    existing = await db.admins.find_one({"username": new_admin.username})
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    admin_dict = new_admin.dict()
    admin_dict["password"] = hash_password(admin_dict["password"])
    await db.admins.insert_one(admin_dict)
    
    # Remove password from response
    admin_dict.pop("password")
    return serialize_doc(admin_dict)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)