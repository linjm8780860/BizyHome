/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    tailwindcss: {},
    'postcss-pxtorem':
      process.env.NEXT_PUBLIC_PLATFORM === 'wap'
        ? {
            rootValue: 37.5, // 基于设计稿宽度375px计算
            propList: ['*'],
            selectorBlackList: [/^\.pc-/, /^:root$/], // 以.pc-开头的类名不转换
            minPixelValue: 2, // 小于2px的不转换
            mediaQuery: false, // 媒体查询内的px也不转换
          }
        : false,
  },
};

export default config;
