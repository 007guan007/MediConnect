import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import image1 from '../../assets/images/image0001.png';
import image2 from '../../assets/images/image0002.jpg';
import image3 from '../../assets/images/image0003.jpg';
import '../../styles/LandingCarousel.css';

const slides = [
  {
    image: image1,
    title: 'MediConnect 在线医疗平台',
    desc: '安全、便捷的在线问诊与健康管理，触手可及',
    cta: { text: '立即咨询', to: '/login', primary: true },
    cta2: { text: '服务详情', to: '/about', primary: false },
  },
  {
    image: image2,
    title: '在线问诊 · 多方式沟通',
    desc: '支持文字、语音、视频问诊，与医生实时沟通，获取诊断建议与处方',
    cta: { text: '立即登录', to: '/login', primary: true },
    cta2: { text: '平台介绍', to: '/about', primary: false },
  },
  {
    image: image3,
    title: '健康管理 · 药品咨询与配送',
    desc: '上传体检报告、记录健康数据，药品信息查询与在线预约配送',
    cta: { text: '开始使用', to: '/register', primary: true },
    cta2: { text: '帮助中心', to: '/help', primary: false },
  },
];

/**
 * 落地页头部轮播图
 * 使用 assets/images 下的图片素材，支持自动轮播与左右切换
 */
function LandingCarousel() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const goTo = (index) => {
    setCurrent((index + slides.length) % slides.length);
  };

  return (
    <section className="landing-carousel">
      <div className="landing-carousel-track">
        {slides.map((slide, index) => (
          <div
            key={index}
            className={`landing-carousel-slide ${index === current ? 'landing-carousel-slide-active' : ''}`}
            style={{ backgroundImage: `url(${slide.image})` }}
          >
            <div className="landing-carousel-overlay" />
            <div className="landing-carousel-content">
              <h2 className="landing-carousel-title">{slide.title}</h2>
              <p className="landing-carousel-desc">{slide.desc}</p>
              <div className="landing-carousel-cta">
                <Link
                  to={slide.cta.to}
                  className={slide.cta.primary ? 'landing-carousel-btn landing-carousel-btn-primary' : 'landing-carousel-btn landing-carousel-btn-secondary'}
                >
                  {slide.cta.text}
                </Link>
                <Link
                  to={slide.cta2.to}
                  className={slide.cta2.primary ? 'landing-carousel-btn landing-carousel-btn-primary' : 'landing-carousel-btn landing-carousel-btn-secondary'}
                >
                  {slide.cta2.text}
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 底部波浪分隔线（双层，错相流动） */}
      <div className="landing-carousel-waves" aria-hidden="true">
        <svg className="landing-carousel-wave landing-carousel-wave-1" viewBox="0 0 1440 90" preserveAspectRatio="none">
          <path d="M0,50 C240,22 480,82 720,50 C960,18 1200,82 1440,50 L1440,90 L0,90 Z" />
        </svg>
        <svg className="landing-carousel-wave landing-carousel-wave-2" viewBox="0 0 1440 90" preserveAspectRatio="none">
          <path d="M0,52 C300,84 600,26 900,52 C1140,82 1320,34 1440,52 L1440,90 L0,90 Z" />
        </svg>
      </div>

      <button
        type="button"
        className="landing-carousel-arrow landing-carousel-arrow-prev"
        aria-label="上一张"
        onClick={() => goTo(current - 1)}
      >
        ‹
      </button>
      <button
        type="button"
        className="landing-carousel-arrow landing-carousel-arrow-next"
        aria-label="下一张"
        onClick={() => goTo(current + 1)}
      >
        ›
      </button>

      <div className="landing-carousel-dots">
        {slides.map((_, index) => (
          <button
            key={index}
            type="button"
            className={`landing-carousel-dot ${index === current ? 'landing-carousel-dot-active' : ''}`}
            aria-label={`第 ${index + 1} 张`}
            onClick={() => goTo(index)}
          />
        ))}
      </div>
    </section>
  );
}

export default LandingCarousel;
