import httpx
from typing import Dict, List, Optional
from app.config import settings


class MarketService:
    @staticmethod
    async def get_realtime_price(stock_code: str) -> Optional[dict]:
        """获取单个股票实时价格"""
        market = "sh" if stock_code.startswith("6") else "sz"
        url = f"{settings.TENCENT_MARKET_URL}{market}{stock_code}"
        
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get(url)
                if response.status_code == 200:
                    return MarketService._parse_tencent_data(response.text, stock_code)
        except Exception as e:
            print(f"获取行情失败: {e}")
        return None

    @staticmethod
    async def get_multiple_prices(stock_codes: List[str]) -> Dict[str, dict]:
        """批量获取股票价格"""
        if not stock_codes:
            return {}
        
        codes = []
        for code in stock_codes:
            codes.append(f"sh{code}" if code.startswith("6") else f"sz{code}")
        
        url = f"{settings.TENCENT_MARKET_URL}{','.join(codes)}"
        results = {}
        
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get(url)
                if response.status_code == 200:
                    lines = response.text.strip().split("\n")
                    for i, code in enumerate(stock_codes):
                        if i < len(lines):
                            parsed = MarketService._parse_tencent_data(lines[i], code)
                            if parsed:
                                results[code] = parsed
        except Exception as e:
            print(f"批量获取行情失败: {e}")
        
        return results

    @staticmethod
    def _parse_tencent_data(data: str, code: str = "") -> Optional[dict]:
        """解析腾讯行情数据"""
        try:
            if "=" not in data:
                return None
            values = data.split("=")[1].strip('"').split("~")
            if len(values) < 40:
                return None
            
            current = float(values[3])
            yesterday = float(values[4])
            change = current - yesterday
            change_ratio = (change / yesterday * 100) if yesterday > 0 else 0
            
            return {
                "stock_code": code,
                "stock_name": values[1],
                "current_price": current,
                "yesterday_close": yesterday,
                "today_open": float(values[5]),
                "volume": float(values[6]),
                "change": change,
                "change_ratio": change_ratio,
                "high": float(values[33]),
                "low": float(values[34]),
                "bid_price": float(values[9]),
                "ask_price": float(values[19]),
            }
        except Exception:
            return None

    @staticmethod
    async def get_market_index() -> Optional[Dict[str, dict]]:
        """获取大盘指数"""
        indices = {
            "sh000001": "上证指数",
            "sz399001": "深证成指", 
            "sz399006": "创业板指"
        }
        return await MarketService.get_multiple_prices(list(indices.keys()))


market_service = MarketService()
