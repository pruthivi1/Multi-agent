// src/components/dashboard/WelcomeBanner.jsx
import React from 'react';
import { Sun, Moon, Sunrise, Sunset } from 'lucide-react';

export default function WelcomeBanner() {
  // Dynamic greeting based on current local time
  const getGreetingData = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      return {
        greeting: 'Good Morning',
        icon: Sun,
        iconBg: 'radial-gradient(circle, #FDE047 30%, #F59E0B 80%)',
        glowColor: 'rgba(245, 158, 11, 0.8)',
      };
    } else if (hour >= 12 && hour < 17) {
      return {
        greeting: 'Good Afternoon',
        icon: Sun,
        iconBg: 'radial-gradient(circle, #FBBF24 30%, #EA580C 80%)',
        glowColor: 'rgba(234, 88, 12, 0.8)',
      };
    } else if (hour >= 17 && hour < 21) {
      return {
        greeting: 'Good Evening',
        icon: Sunset,
        iconBg: 'radial-gradient(circle, #F472B6 30%, #9333EA 80%)',
        glowColor: 'rgba(147, 51, 234, 0.8)',
      };
    } else {
      return {
        greeting: 'Good Night',
        icon: Moon,
        iconBg: 'radial-gradient(circle, #818CF8 30%, #312E81 80%)',
        glowColor: 'rgba(99, 102, 241, 0.8)',
      };
    }
  };

  const { greeting, icon: TimeIcon, iconBg, glowColor } = getGreetingData();

  return (
    <div className="hero-banner">
      {/* Mountain Silhouette SVG Landscape background */}
      <svg className="hero-banner-bg" viewBox="0 0 1000 120" preserveAspectRatio="none">
        <defs>
          <linearGradient id="mountGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#EA580C" stopOpacity="0.4" />
            <stop offset="40%" stopColor="#818CF8" stopOpacity="0.5" />
            <stop offset="70%" stopColor="#312E81" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="mountGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F97316" stopOpacity="0.6" />
            <stop offset="50%" stopColor="#6366F1" stopOpacity="0.7" />
            <stop offset="80%" stopColor="#1E1B4B" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#090D1A" stopOpacity="1" />
          </linearGradient>
        </defs>
        {/* Back distant mountains */}
        <path
          d="M0,120 L0,75 Q120,40 260,65 T520,38 T760,20 T1000,50 L1000,120 Z"
          fill="url(#mountGrad1)"
        />
        {/* Foreground mountain ridges */}
        <path
          d="M0,120 L0,92 Q180,68 360,85 T700,55 T900,42 L1000,60 L1000,120 Z"
          fill="url(#mountGrad2)"
        />
      </svg>

      <div className="hero-banner-content">
        <div
          className="sun-icon-wrapper"
          style={{ background: iconBg, boxShadow: `0 0 24px ${glowColor}` }}
        >
          <TimeIcon size={26} color="#FFFFFF" strokeWidth={2.4} />
        </div>
        <div className="hero-greeting">
          <h2>{greeting}, Pruthivi Raj!</h2>
          <p>Here's your business overview for today.</p>
        </div>
      </div>

      <div className="hero-banner-quote">
        <span className="quote-text">"Focus on building what matters."</span>
        <span className="quote-author">— FounderOS</span>
      </div>
    </div>
  );
}
