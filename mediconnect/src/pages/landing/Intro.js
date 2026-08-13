import React from 'react';
import '../../styles/landing/LandingIntro.css';
import { Link } from 'react-router-dom';
import introImage from '../../assets/images/images0007.jpg';

function Intro() {
    return (
        <section className="landing-intro">
            <div className="landing-intro-inner">
                <div className="landing-intro-text mc-reveal">
                    <h2 className="landing-intro-title">关于 MediConnect 医疗平台</h2>
                    <p className="landing-intro-para">
                        MediConnect 是一款面向在线医疗场景的平台，致力于为用户提供安全、便捷的问诊、健康管理与药品咨询服务。平台采用 B/S 架构，基于 React 与 Node.js 技术栈，实现用户管理、在线问诊、健康档案、药品咨询与配送及后台管理等功能，满足患者、医生与管理员多角色需求。
                    </p>
                    <ul className="landing-intro-list">
                        <li>
                            <span className="landing-intro-check" aria-hidden>✓</span>
                            <span className="landing-intro-item"><strong>专业问诊</strong>：支持文字、语音、视频多种问诊方式，医生资质审核保障服务专业可靠，诊断建议与处方开具流程清晰。</span>
                        </li>
                        <li>
                            <span className="landing-intro-check" aria-hidden>✓</span>
                            <span className="landing-intro-item"><strong>健康管理</strong>：上传体检报告、记录血压血糖与运动数据，平台生成个性化健康报告与养生建议，助力健康管理。</span>
                        </li>
                        <li>
                            <span className="landing-intro-check" aria-hidden>✓</span>
                            <span className="landing-intro-item"><strong>高效服务</strong>：药品信息查询与用药指导、处方药品在线预约与配送，问诊与购药闭环，提升就医与用药效率。</span>
                        </li>
                    </ul>
                    <p className="landing-intro-cta">
                        专业在线医疗服务，保障健康，
                        <Link to="/about" className="landing-intro-cta-link">立即咨询 →</Link>
                    </p>
                </div>
                <div className="landing-intro-image mc-reveal" style={{ '--mc-delay': '0.16s' }}>
                    <img src={introImage} alt="MediConnect 在线医疗平台" />
                </div>
            </div>
        </section>
    );
}

export default Intro;
