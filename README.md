# 美食标记 (Mark Food)

基于位置的美食标记与发现应用 —— 用户发现好吃的餐厅，快速标记并分享，打开地图即可发现附近美食。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Taro 4.x + Vue 3 + TypeScript + Pinia |
| 后端 | NestJS 11 + TypeScript |
| 数据库 | MongoDB (Mongoose) |
| 缓存 | Redis (ioredis + cache-manager) |
| 包管理 | pnpm (Monorepo) |

## 项目结构 (Monorepo)

```
mark-food/
├── package.json              # 根配置 - 一键启动脚本
├── pnpm-workspace.yaml       # pnpm workspace 配置
├── docker-compose.yml        # MongoDB + Redis 一键启动
├── .gitignore
├── mark-food-front/          # 前端 (Taro + Vue3 + TS)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── index/        # 首页 - 地图附近发现
│   │   │   ├── create/       # 创建标记
│   │   │   ├── detail/       # 标记详情
│   │   │   ├── my-marks/     # 我的标记
│   │   │   └── tags/         # 标签管理
│   │   ├── services/api.ts   # API 请求层
│   │   ├── stores/           # Pinia 状态管理
│   │   │   ├── user.ts       # 用户状态
│   │   │   └── tag.ts        # 标签状态
│   │   └── app.config.ts     # 应用配置
│   └── config/               # Taro 构建配置
│
└── mark-food-backend/        # 后端 (NestJS)
    ├── src/
    │   ├── modules/
    │   │   ├── user/         # 用户模块
    │   │   ├── tag/          # 标签模块
    │   │   ├── mark/         # 标记模块 (核心)
    │   │   └── upload/       # 文件上传
    │   ├── common/           # 公共模块
    │   │   ├── guards/       # 认证守卫
    │   │   ├── filters/      # 异常过滤器
    │   │   ├── interceptors/ # 响应拦截器
    │   │   └── decorators/   # 自定义装饰器
    │   └── config/           # 配置
    └── .env                  # 环境变量
```

## 快速启动 🚀

### 前置条件

- Node.js >= 18
- pnpm >= 10

### 第一步：启动基础设施

```bash
# 在项目根目录启动 MongoDB + Redis
docker-compose up -d
```

> 如果你本地已有 MongoDB 和 Redis，可跳过此步。

### 第二步：安装依赖

```bash
# 在项目根目录执行（一次性安装所有子包依赖）
pnpm install
```

### 第三步：一键启动前后端

```bash
# 在项目根目录执行 —— 前后端同时启动！
pnpm dev
```

- 后端启动在: **http://localhost:3000**
- 前端 (H5) 启动在: **http://localhost:10086**

### 单独启动

```bash
# 仅启动后端
pnpm dev:backend

# 仅启动前端
pnpm dev:front

# 构建生产版本
pnpm build
```

### 微信小程序模式

```bash
cd mark-food-front
pnpm dev:weapp
# 用微信开发者工具打开 dist 目录
```

## 可用脚本

| 命令 | 说明 |
|------|------|
| `pnpm dev` | **一键启动** 前后端开发服务器 |
| `pnpm dev:backend` | 仅启动后端 (NestJS watch 模式) |
| `pnpm dev:front` | 仅启动前端 (Taro H5 watch 模式) |
| `pnpm build` | 构建前后端生产版本 |
| `pnpm lint` | 代码检查 |
| `pnpm clean` | 清理所有 node_modules 和 dist |

## 核心功能

### 首页 - 附近发现
- 自动定位，地图展示附近美食标记
- 支持搜索任意地区
- 范围筛选：500m / 1km / 3km / 5km / 10km
- 标签筛选：好吃 / 想去 / 去过 / 全部
- 地图/列表视图切换

### 标记创建
- 选择标签（好吃/难吃/想去/去过/自定义）
- 自动定位 + 手动选点
- 可选：照片（最多9张）、点评（500字）、评分（1-5星）、人均消费
- 公开/私密可见性设置
- 离线草稿自动保存

### 标记详情
- 完整信息展示（照片、点评、评分、消费）
- 一键导航（调起高德/百度/Apple地图）
- 微信分享卡片
- 编辑/删除（仅创建者）

### 标签管理
- 4个默认标签：好吃、难吃、想去、去过
- 支持自定义标签（名称+颜色+图标）
- 按使用频率排序

### 我的标记
- 查看自己所有标记
- 按标签筛选、关键词搜索
- 编辑、删除操作

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/user/login | 用户登录 |
| GET | /api/user/profile | 获取用户信息 |
| PUT | /api/user/profile | 更新用户信息 |
| GET | /api/tags | 获取标签列表 |
| POST | /api/tags | 创建自定义标签 |
| DELETE | /api/tags/:id | 删除标签 |
| GET | /api/marks/nearby | 附近发现 |
| GET | /api/marks/:id | 标记详情 |
| POST | /api/marks | 创建标记 |
| PUT | /api/marks/:id | 更新标记 |
| DELETE | /api/marks/:id | 删除标记 |
| GET | /api/marks/user/mine | 我的标记列表 |
| POST | /api/upload | 上传文件 |

## 环境变量

后端 `mark-food-backend/.env` 文件：

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/mark-food
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
WECHAT_APP_ID=
WECHAT_APP_SECRET=
```
