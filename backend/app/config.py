from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    APP_NAME: str = "A股风控看板"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    
    DATABASE_URL: str = "sqlite:///./stock_risk.db"
    
    JWT_SECRET_KEY: str = "your-secret-key-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080
    JWT_EXPIRATION_HOURS: int = 168
    
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    TENCENT_MARKET_URL: str = "https://qt.gtimg.cn/q="
    
    class Config:
        env_file = ".env"
        extra = "allow"


settings = Settings()
