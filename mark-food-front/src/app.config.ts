export default defineAppConfig({
  pages: [
    'pages/index/index',
    'pages/create/index',
    'pages/detail/index',
    'pages/my-marks/index',
    'pages/tags/index',
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#FF6B6B',
    navigationBarTitleText: '美食标记',
    navigationBarTextStyle: 'white',
  },
  tabBar: {
    color: '#999999',
    selectedColor: '#FF6B6B',
    backgroundColor: '#ffffff',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '发现',
      },
      {
        pagePath: 'pages/my-marks/index',
        text: '我的标记',
      },
      {
        pagePath: 'pages/tags/index',
        text: '标签',
      },
    ],
  },
  permission: {
    'scope.userLocation': {
      desc: '你的位置信息将用于发现附近美食',
    },
  },
  requiredPrivateInfos: ['getLocation'],
});
