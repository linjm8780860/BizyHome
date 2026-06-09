'use client';

import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import Image from 'next/image';

interface QrCodeDisplayProps {
  codeUrl: string;
  logo?: string;
  size?: number;
  logoSize?: number;
  loading?: boolean;
}

export default function QrCodeDisplay({
  codeUrl,
  logo = 'data:image/png;base64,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',
  size = 240,
  logoSize = 60,
  loading = false,
}: QrCodeDisplayProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    const generateQRCode = async () => {
      try {
        // 生成二维码的DataURL
        const qrDataUrl = await QRCode.toDataURL(codeUrl, {
          width: size,
          margin: 1,
          color: {
            dark: '#000000',
            light: '#ffffff',
          },
        });
        setDataUrl(qrDataUrl);
      } catch (err) {
        console.error('生成二维码失败', err);
      }
    };

    if (codeUrl) {
      generateQRCode();
    }
  }, [codeUrl, size]);

  if (loading) {
    return (
      <div className="flex justify-center items-center" style={{ width: size, height: size }}>
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-white"></div>
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        className="flex justify-center items-center bg-gray-800"
        style={{ width: size, height: size }}
      >
        <span>加载中...</span>
      </div>
    );
  }

  return (
    <div className="relative p-4 bg-white rounded-md flex justify-center items-center">
      <Image
        src={dataUrl}
        alt="二维码"
        width={size}
        height={size}
        className={`w-[${size}px] h-[${size}px]`}
      />
      <div
        className="absolute"
        style={{
          width: `${logoSize}px`,
          height: `${logoSize}px`,
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          backgroundColor: 'white',
          padding: '2px',
          borderRadius: '4px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <img
          src={logo}
          alt="Logo"
          width={logoSize - 4}
          height={logoSize - 4}
          style={{ width: '100%', height: '100%' }}
        />
      </div>
    </div>
  );
}
