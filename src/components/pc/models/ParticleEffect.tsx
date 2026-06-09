'use client';

import React, { useEffect, useRef } from 'react';

interface ParticleEffectProps {
  text?: string;
}

interface ParticleType {
  x: number;
  y: number;
  dest: { x: number; y: number };
  r: number;
  vx: number;
  vy: number;
  accX: number;
  accY: number;
  friction: number;
  color: string;
  render: () => void;
}

export default function ParticleEffect({ text = 'BizyAir' }: ParticleEffectProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !headlineRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const headline = headlineRef.current;
    let particles: ParticleType[] = [];
    let amount = 0;
    const mouse = { x: -9999, y: -9999 };
    const radius = 1;
    const colors = [
      'rgba(124,58,237,1)', // 粒子颜色在这里修改rgb格式
      'rgba(150,97,241,1)',
      'rgba(189,156,246,1)',
      'rgba(40,197,250,1)',
      'rgba(147,226,253,1)',
    ];

    let ww = window.innerWidth;
    let wh = window.innerHeight;

    function Particle(this: any, x: number, y: number) {
      this.x = Math.random() * ww;
      this.y = Math.random() * wh;
      this.dest = { x: x, y: y };
      this.r = Math.random() * 2 * Math.PI;
      this.vx = (Math.random() - 0.5) * 25;
      this.vy = (Math.random() - 0.5) * 25;
      this.accX = 0;
      this.accY = 0;
      this.friction = Math.random() * 0.025 + 0.94;
      this.color = colors[Math.floor(Math.random() * colors.length)];
    }

    Particle.prototype.render = function () {
      this.accX = (this.dest.x - this.x) / 1000;
      this.accY = (this.dest.y - this.y) / 1000;
      this.vx += this.accX;
      this.vy += this.accY;
      this.vx *= this.friction;
      this.vy *= this.friction;
      this.x += this.vx;
      this.y += this.vy;
      ctx!.fillStyle = this.color;
      ctx!.beginPath();
      ctx!.arc(this.x, this.y, this.r, Math.PI * 2, 0);
      ctx!.fill();
      const a = this.x - mouse.x;
      const b = this.y - mouse.y;
      const distance = Math.sqrt(a * a + b * b);
      if (distance < radius * 75) {
        this.accX = (this.x - mouse.x) / 100;
        this.accY = (this.y - mouse.y) / 100;
        this.vx += this.accX;
        this.vy += this.accY;
      }
    };

    function onMouseMove(e: MouseEvent) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }

    function onTouchMove(e: TouchEvent) {
      if (e.touches.length > 0) {
        mouse.x = e.touches[0].clientX;
        mouse.y = e.touches[0].clientY;
      }
    }

    function onTouchEnd() {
      mouse.x = -9999;
      mouse.y = -9999;
    }

    function initScene() {
      ww = canvas.width = window.innerWidth;
      wh = canvas.height = window.innerHeight;
      ctx!.clearRect(0, 0, canvas.width, canvas.height);

      // 加载字体
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.type = 'text/css';
      link.href = 'https://fonts.googleapis.com/css?family=Abril+Fatface';
      document.getElementsByTagName('head')[0].appendChild(link);

      ctx!.font = 'bold 20vw "Abril Fatface"';
      ctx!.textAlign = 'center';
      ctx!.fillText(headline.innerHTML, ww / 2, (wh * 1) / 2);

      const data = ctx!.getImageData(0, 0, ww, wh).data;
      ctx!.clearRect(0, 0, canvas.width, canvas.height);
      ctx!.globalCompositeOperation = 'screen';

      particles = [];
      for (let i = 0; i < ww; i += Math.round(ww / 200)) {
        for (let j = 0; j < wh; j += Math.round(ww / 200)) {
          if (data[(i + j * ww) * 4 + 3] > 200) {
            particles.push(new (Particle as any)(i, j) as ParticleType);
          }
        }
      }
      amount = particles.length;
    }

    function render() {
      ctx!.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < amount; i++) {
        particles[i].render();
      }
      requestAnimationFrame(render);
    }

    function resize() {
      ww = canvas.width = window.innerWidth;
      wh = canvas.height = window.innerHeight;
    }

    function init() {
      initScene();
      requestAnimationFrame(render);
      window.addEventListener('resize', resize);
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('touchmove', onTouchMove);
      window.addEventListener('touchend', onTouchEnd);
    }

    init();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, []);

  return (
    <>
      <h1 id="headline" ref={headlineRef} className="absolute opacity-0">
        {text}
      </h1>
      <canvas ref={canvasRef} id="canvas" className="absolute inset-0 w-full h-full z-0" />
    </>
  );
}
