"use client";

import React, { useEffect, useState } from 'react';
import { MapPin, CloudRain, Gift, Home, Ticket, User, Menu, Loader2, X, Timer } from 'lucide-react';

export default function MainPage() {
  const [teeTimes, setTeeTimes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userInfo, setUserInfo] = useState<any>(null);
  
  // 🚨 패닉 모드 상태 추가
  const [showPanic, setShowPanic] = useState(false);
  const [timeLeft, setTimeLeft] = useState(59 * 60 + 59); // 59분 59초 카운트다운

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/pricing');
        const data = await res.json();
        if (data.status === 'success') {
          setTeeTimes(data.data);
          setUserInfo(data.user);

          // [시뮬레이션] 2초 뒤에 근처에 있는 사람(isNearby)에게만 패닉 팝업 발동!
          if (data.user?.isNearby) {
            setTimeout(() => setShowPanic(true), 2000);
          }
        }
      } catch (error) {
        console.error("데이터 로딩 실패:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();

    // 타이머 작동 로직
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 시간 포맷팅 (MM:SS)
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (loading) {
    return (
      <div className="flex h-screen justify-center items-center bg-gray-50">
        <Loader2 className="animate-spin text-blue-500" size={40} />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50 max-w-md mx-auto shadow-2xl overflow-hidden relative">
      
      {/* ==================================================================
          🚨 [패닉 모드 팝업] - 조건부 렌더링
          ================================================================== */}
      {showPanic && (
        <div className="absolute inset-0 z-50 bg-black/90 flex flex-col justify-center items-center p-6 animate-in fade-in zoom-in duration-300">
          <div className="absolute top-10 right-0 w-full flex justify-center">
            <div className="bg-red-600 text-white font-black px-4 py-1 rounded-full animate-pulse flex items-center gap-2 shadow-[0_0_15px_rgba(220,38,38,0.7)]">
              <Timer size={16} />
              마감임박 {formatTime(timeLeft)}
            </div>
          </div>

          <div className="text-center text-white mb-8">
            <h2 className="text-3xl font-black italic mb-2 text-yellow-400 drop-shadow-lg">
              PANIC DEAL!
            </h2>
            <p className="text-gray-300 text-lg leading-snug">
              고객님 위치에서 <span className="text-white font-bold underline">딱 25분</span> 걸립니다.<br/>
              지금 출발하면 이 가격!
            </p>
          </div>

          <div className="bg-white text-black p-6 rounded-3xl w-full max-w-xs text-center transform rotate-1 shadow-2xl border-4 border-yellow-400 relative">
            <div className="absolute -top-3 -left-3 bg-blue-600 text-white text-xs font-bold px-3 py-1 rounded-full">
              CLUB 72
            </div>
            <h3 className="text-gray-500 font-bold mb-1">오늘 14:00 티오프</h3>
            <div className="text-4xl font-black text-red-600 mb-2 tracking-tighter">
              120,000원
            </div>
            <p className="text-xs text-gray-400 line-through mb-4">정가 280,000원</p>
            
            <button className="w-full bg-black text-white py-4 rounded-xl font-bold text-lg hover:bg-gray-800 transition-colors shadow-lg active:scale-95">
              ⚡️ 지금 바로 잡기
            </button>
          </div>

          <button 
            onClick={() => setShowPanic(false)}
            className="mt-8 text-gray-500 underline text-sm hover:text-white transition-colors"
          >
            괜찮습니다, 비싸게 칠게요.
          </button>
        </div>
      )}

      {/* ==================================================================
          [기본 메인 화면] - 뒤에 깔려있는 화면
          ================================================================== */}
      <header className="bg-white p-4 flex justify-between items-center sticky top-0 z-10 shadow-sm">
        <h1 className="text-2xl font-black text-black tracking-tighter">TUGOL</h1>
        <div className="flex items-center gap-3">
          <div className="flex items-center text-sm font-bold text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
            <MapPin size={14} className="mr-1 text-blue-500" />
            인천 (Club 72)
          </div>
        </div>
      </header>

      <div className="bg-black text-white p-5 m-4 rounded-2xl relative overflow-hidden cursor-pointer">
        <div className="relative z-10">
          <div className="text-xs font-bold text-yellow-400 mb-1">
            {userInfo?.segment === 'PRESTIGE' ? '👑 VIP PRESTIGE' : '😀 WELCOME'}
          </div>
          <h2 className="text-lg font-bold leading-tight">
            {userInfo?.isNearby ? '📍 현재 골프장 근처시군요!' : '회원님,'}<br/>
            오늘 <span className="text-yellow-400">특별 혜택</span>을 확인하세요.
          </h2>
        </div>
        <div className="absolute right-[-20px] bottom-[-20px] opacity-20">
          <Gift size={100} />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-24">
        <h3 className="font-bold text-gray-800 mb-3 text-lg flex items-center">
          실시간 AI 추천가
          <span className="ml-2 text-xs font-normal text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full">Live</span>
        </h3>
        
        <div className="space-y-3">
          {teeTimes.map((item, index) => (
            <div key={index} className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl font-bold text-gray-900">{item.time}</span>
                  {item.reasons.some((r: string) => r.includes('우천')) && (
                     <span className="text-[10px] font-bold bg-blue-100 text-blue-600 px-2 py-1 rounded">☔️ 우천</span>
                  )}
                </div>
                <div className="text-right">
                  {item.finalPrice < item.basePrice && (
                    <div className="text-xs text-gray-400 line-through decoration-gray-400">
                      {item.basePrice.toLocaleString()}
                    </div>
                  )}
                  <div className={`text-xl font-black ${item.finalPrice < item.basePrice ? 'text-red-500' : 'text-gray-900'}`}>
                    {item.finalPrice.toLocaleString()}<span className="text-sm font-normal text-gray-500">원</span>
                  </div>
                </div>
              </div>
              {item.finalPrice < item.basePrice && (
                <div className="mt-2 pt-2 border-t border-gray-50">
                   <div className="flex flex-wrap gap-1">
                    {item.reasons.map((reason: string, idx: number) => (
                        <span key={idx} className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                            {reason}
                        </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <nav className="fixed bottom-0 w-full max-w-md bg-white border-t border-gray-200 flex justify-around py-4 text-xs font-medium text-gray-400 z-50">
        <button className="flex flex-col items-center text-black"><Home size={24} className="mb-1" />홈</button>
        <button className="flex flex-col items-center hover:text-black"><Ticket size={24} className="mb-1" />예약</button>
        <button className="flex flex-col items-center hover:text-black"><User size={24} className="mb-1" />MY</button>
        <button className="flex flex-col items-center hover:text-black"><Menu size={24} className="mb-1" />메뉴</button>
      </nav>
    </div>
  );
}