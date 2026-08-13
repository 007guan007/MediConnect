import React, { useEffect, useMemo, useRef } from 'react';
import LandingHeader from './LandingHeader';
import LandingCarousel from './LandingCarousel';
import Intro from './Intro';
import Advantage from './Advantage';
import Service from './Service';
import Consult from './Consult';
import LandingFooter from './LandingFooter';
import Navigater from './Navigater';
import '../../styles/landing/LandingBase.css';

function LandingHome() {
  useEffect(() => {
    const hash = window.location.hash?.slice(1);
    if (hash) {
      const el = document.getElementById(hash);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
      }
    }
  }, []);

  // 滚动入场：默认可见；JS 可用时先隐藏，进入视口再浮出
  useEffect(() => {
    const els = Array.from(document.querySelectorAll('.mc-reveal'));
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }
    els.forEach((el) => el.classList.add('mc-reveal-init'));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            entry.target.classList.remove('mc-reveal-init');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // 鼠标跟随光晕（fixed 层，rAF 节流，不参与文档流）
  const cursorGlowRef = useRef(null);
  useEffect(() => {
    let raf = 0;
    const onMove = (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (cursorGlowRef.current) {
          cursorGlowRef.current.style.transform = `translate3d(${e.clientX - 200}px, ${e.clientY - 200}px, 0)`;
        }
      });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // 全页漂浮粒子（青色医疗系）
  const particles = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const teal = Math.random() > 0.3;
        const color = teal ? '20,184,166' : '47,128,237';
        const size = 2 + Math.random() * 5;
        return {
          id: i,
          left: Math.random() * 100,
          top: Math.random() * 100,
          size,
          color,
          drift: 12 + Math.random() * 26,
          duration: 8 + Math.random() * 12,
          delay: -(Math.random() * 14),
          opacity: 0.25 + Math.random() * 0.4,
          glow: Math.max(size * 3, 12),
        };
      }),
    []
  );

  return (
    <div className="landing">
      {/* 鼠标跟随光晕 */}
      <div ref={cursorGlowRef} className="landing-cursor-glow" aria-hidden="true" />
      {/* 全页漂浮粒子背景 */}
      <div className="landing-particles" aria-hidden="true">
        {particles.map((p) => (
          <span
            key={p.id}
            className="landing-particle"
            style={{
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: p.size,
              height: p.size,
              background: `rgba(${p.color}, 0.9)`,
              boxShadow: `0 0 ${p.glow}px rgba(${p.color}, 0.55)`,
              opacity: p.opacity,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
              '--mc-drift': `${p.drift}px`,
            }}
          />
        ))}
      </div>

      {/* 头部 */}
      <LandingHeader />
      {/* 轮播图 */}
      <LandingCarousel />

      {/* 介绍 */}
      <Intro />
      
      {/* 核心服务 */}
      <Service />
      {/* 优势 */}
      <Advantage />

      
      {/* 咨询 */}
      <Consult />
      {/* 底部 */}
      <LandingFooter />
      {/* 右侧浮动咨询导航 */}
      
    </div>
  );
}

export default LandingHome;
