import React, { useEffect } from 'react';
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

  return (
    <div className="landing">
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
