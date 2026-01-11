const express = require('express');
const app = express();
const port = 3000;

// ==========================================
// 1. 설정 및 API 키
// ==========================================
const SERVICE_KEY = "NwgEa6HGLI8PMX4mZ7CHJQQ8+IOpTUvBwyouT5ZETsIlretb26K4827i188UjdSfyc+SKM1aG4+O1FUEmRzz7g=="; 

const CLUB_NAME = "Club 72";
const BASE_PRICE = 250000;
const GRID_X = 54; // 골프장 위치 (인천)
const GRID_Y = 123;

// [NEW] 사용자 데이터 (위치 정보 & 활동 이력 추가)
const userProfile = {
    name: "이회장",
    grade: "VIP",
    // 1. 위치 정보 (현재 사용자가 인천에 있다고 가정)
    currentLocation: { x: 54, y: 123 }, 
    // 2. 활동 이력 (충성도 판단 기준)
    visitCount: 25,       // 최근 접속 횟수 (많음)
    avgStayTime: 45,      // 평균 체류 시간 (45분 - 아주 김)
};

// 기상청 API 함수
async function getWeatherForecast() {
    const now = new Date();
    const timeBlocks = [2, 5, 8, 11, 14, 17, 20, 23];
    let baseHour = 23;
    let baseDateStr = "";
    
    let hour = now.getHours();
    const safeHour = hour - 1;
    for (let t of timeBlocks) if (t <= safeHour) baseHour = t;

    if (hour < 2) {
        const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        baseDateStr = `${yesterday.getFullYear()}${('0' + (yesterday.getMonth() + 1)).slice(-2)}${('0' + yesterday.getDate()).slice(-2)}`;
        baseHour = 23;
    } else {
        baseDateStr = `${now.getFullYear()}${('0' + (now.getMonth() + 1)).slice(-2)}${('0' + now.getDate()).slice(-2)}`;
    }
    const baseTimeStr = ('0' + baseHour).slice(-2) + "00";

    const url = `http://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst`;
    const queryParams = '?' + new URLSearchParams({
        serviceKey: SERVICE_KEY, pageNo: '1', numOfRows: '30', dataType: 'JSON',
        base_date: baseDateStr, base_time: baseTimeStr, nx: GRID_X, ny: GRID_Y
    }).toString();

    try {
        const response = await fetch(url + queryParams);
        const json = await response.json();
        if (json.response.header.resultCode === '00') {
            const items = json.response.body.items.item;
            const popItem = items.find(item => item.category === 'POP');
            return popItem ? parseInt(popItem.fcstValue) : 0;
        }
        return 0;
    } catch (error) { return 0; }
}

// ==========================================
// 2. 라우터 (가격 정책 로직)
// ==========================================
app.get('/', async (req, res) => {
    const rainPop = await getWeatherForecast();
    
    // 티타임: 내일 아침 8시
    const teeOffTime = new Date();
    teeOffTime.setDate(teeOffTime.getDate() + 1);
    teeOffTime.setHours(8, 0, 0, 0);
    const now = new Date();
    const hoursLeft = Math.floor((teeOffTime - now) / (1000 * 60 * 60));

    let currentPrice = BASE_PRICE;
    let reasons = [];

    // (1) 날씨 할인
    if (rainPop >= 60) {
        let dc = BASE_PRICE * 0.2; currentPrice -= dc;
        reasons.push(`☔️ 비 예보(${rainPop}%) 20% 할인`);
    } else if (rainPop >= 30) {
        let dc = BASE_PRICE * 0.1; currentPrice -= dc;
        reasons.push(`☁️ 흐림(${rainPop}%) 10% 할인`);
    }
    
    // (2) 임박티 할인
    if (hoursLeft < 24) {
        let dc = BASE_PRICE * 0.15; currentPrice -= dc;
        reasons.push(`⏰ 임박 티(${hoursLeft}시간 전) 15% 할인`);
    }

    // (3) [NEW] 위치 기반 할인 (LBS)
    // 사용자와 골프장의 좌표가 같거나 아주 가까우면 할인
    if (userProfile.currentLocation.x === GRID_X && userProfile.currentLocation.y === GRID_Y) {
        let dc = BASE_PRICE * 0.1; // 10% 추가 할인
        currentPrice -= dc;
        reasons.push(`📍 현재 골프장 근처에 계시네요! (동네 이웃 10% 할인)`);
    }

    // (4) [NEW] 충성 고객 할인 (CRM)
    // 접속 10회 이상 AND 체류시간 30분 이상
    if (userProfile.visitCount >= 10 && userProfile.avgStayTime >= 30) {
        let dc = 10000; // 정액 할인 (만원)
        currentPrice -= dc;
        reasons.push(`❤️ 충성 고객 감사 쿠폰 (10,000원 즉시 할인)`);
    }

    // HTML 디자인
    const html = `
        <html>
        <head>
            <title>${CLUB_NAME} Smart Booking</title>
            <style>
                body { font-family: 'Helvetica Neue', sans-serif; background-color: #121212; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; color: white; }
                .card { background: linear-gradient(145deg, #1e1e1e, #2a2a2a); padding: 40px; border-radius: 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); width: 380px; text-align: center; border: 1px solid #333; position: relative; overflow: hidden; }
                .badge-container { display: flex; justify-content: center; gap: 5px; margin-bottom: 15px; }
                .badge { font-size: 10px; padding: 4px 8px; border-radius: 4px; font-weight: bold; }
                .badge-vip { background: #d4af37; color: black; }
                .badge-loc { background: #3498db; color: white; }
                h1 { margin: 10px 0; font-size: 26px; letter-spacing: -1px; }
                .price-tag { display: flex; justify-content: center; align-items: baseline; gap: 5px; margin: 20px 0; }
                .original-price { font-size: 18px; color: #666; text-decoration: line-through; }
                .final-price { font-size: 42px; color: #2ecc71; font-weight: bold; }
                .info-box { background: rgba(255,255,255,0.05); padding: 20px; border-radius: 12px; text-align: left; margin-bottom: 20px; font-size: 13px; color: #bbb; }
                .discount-list { list-style: none; padding: 0; text-align: left; margin: 0; }
                .discount-list li { background: rgba(46, 204, 113, 0.1); color: #2ecc71; padding: 8px 12px; border-radius: 6px; margin-bottom: 6px; font-size: 13px; font-weight: bold; display: flex; align-items: center; }
                .btn { background: #2ecc71; color: #000; padding: 16px; width: 100%; border: none; border-radius: 10px; font-size: 16px; font-weight: bold; cursor: pointer; margin-top: 10px; }
                .btn:hover { background: #27ae60; }
            </style>
        </head>
        <body>
            <div class="card">
                <div class="badge-container">
                    <span class="badge badge-vip">👑 LOYALTY</span>
                    <span class="badge badge-loc">📍 NEARBY</span>
                </div>
                <h1>${CLUB_NAME}</h1>
                <p style="color:#777; font-size:12px; margin-top:-5px;">AI Dynamic Pricing System</p>
                
                <div class="price-tag">
                    <span class="original-price">${BASE_PRICE.toLocaleString()}</span>
                    <span class="final-price">${currentPrice.toLocaleString()}</span>
                    <span style="font-size:20px; color:#2ecc71;">원</span>
                </div>
                
                <div class="info-box">
                    <div>👤 <strong>고객:</strong> ${userProfile.name} (최근 ${userProfile.visitCount}회 방문)</div>
                    <div style="margin-top:5px;">📍 <strong>위치:</strong> 인천 (골프장 인근 감지됨)</div>
                    <div style="margin-top:5px;">⏳ <strong>남은 시간:</strong> ${hoursLeft}시간</div>
                </div>

                <ul class="discount-list">
                    ${reasons.map(r => `<li>${r}</li>`).join('')}
                </ul>

                <button class="btn">최저가 예약하기</button>
            </div>
        </body>
        </html>
    `;

    res.send(html);
});

app.listen(port, () => {
    console.log(`🚀 시스템 업데이트 완료: http://localhost:${port}`);
});