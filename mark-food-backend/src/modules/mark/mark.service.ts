import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Mark, MarkDocument } from './schemas/mark.schema';
import { CreateMarkDto, UpdateMarkDto, NearbyQueryDto } from './dto/mark.dto';
import { TagService } from '../tag/tag.service';
import { UserService } from '../user/user.service';
import { Cache } from '@nestjs/cache-manager';
import { Inject } from '@nestjs/common';

@Injectable()
export class MarkService {
  constructor(
    @InjectModel(Mark.name) private markModel: Model<MarkDocument>,
    private readonly tagService: TagService,
    private readonly userService: UserService,
    @Inject('CACHE_MANAGER') private cacheManager: Cache,
  ) {}

  /** 创建标记 */
  async create(userId: string, dto: CreateMarkDto): Promise<MarkDocument> {
    // 获取标签信息
    const tag = await this.tagService.findByName(
      '', // 先通过 id 查找
      userId,
    );
    let tagName = '好吃';
    let tagColor = '#FF6B6B';

    if (Types.ObjectId.isValid(dto.tagId)) {
      const tagDoc = await this.tagService.getUserTags(userId);
      const found = tagDoc.find((t) => t._id.toString() === dto.tagId);
      if (found) {
        tagName = found.name;
        tagColor = found.color;
        await this.tagService.incrementUseCount(found._id.toString());
      }
    }

    const mark = new this.markModel({
      userId: new Types.ObjectId(userId),
      tagId: new Types.ObjectId(dto.tagId),
      tagName,
      tagColor,
      location: dto.location,
      comment: dto.comment || '',
      rating: dto.rating ?? 0,
      pricePerPerson: dto.pricePerPerson ?? 0,
      photos: dto.photos || [],
      isPublic: dto.isPublic ?? true,
    });

    const saved = await mark.save();

    // 更新用户标记计数
    await this.userService.incrementMarkCount(userId);

    // 清除附近缓存
    await this.clearNearbyCache();

    return saved;
  }

  /** 获取标记详情 */
  async findById(markId: string): Promise<any> {
    const mark = await this.markModel
      .findById(markId)
      .populate('userId', 'nickname avatarUrl')
      .exec();

    if (!mark) return null;

    return {
      id: mark._id.toString(),
      userId: (mark.userId as any)?._id?.toString() || mark.userId.toString(),
      userNickname: (mark.userId as any)?.nickname || '匿名用户',
      userAvatar: (mark.userId as any)?.avatarUrl || '',
      tagId: mark.tagId.toString(),
      tagName: mark.tagName,
      tagColor: mark.tagColor,
      location: mark.location,
      comment: mark.comment,
      rating: mark.rating,
      pricePerPerson: mark.pricePerPerson,
      photos: mark.photos,
      isPublic: mark.isPublic,
      createdAt: mark.createdAt,
      updatedAt: mark.updatedAt,
    };
  }

  /** 附近发现：基于经纬度搜索范围内的标记 */
  async findNearby(query: NearbyQueryDto): Promise<{ items: any[]; total: number }> {
    const {
      latitude,
      longitude,
      radius = 3000,
      tagName,
      page = 1,
      pageSize = 20,
    } = query;

    const cacheKey = `nearby:${latitude}:${longitude}:${radius}:${tagName || 'all'}:${page}`;
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) return cached as any;

    // 计算经纬度范围（近似）
    const latDelta = radius / 111320;
    const lngDelta = radius / (111320 * Math.cos((latitude * Math.PI) / 180));

    const filter: any = {
      isActive: true,
      isPublic: true,
      'location.latitude': {
        $gte: latitude - latDelta,
        $lte: latitude + latDelta,
      },
      'location.longitude': {
        $gte: longitude - lngDelta,
        $lte: longitude + lngDelta,
      },
    };

    if (tagName) {
      filter.tagName = tagName;
    }

    const total = await this.markModel.countDocuments(filter);
    const marks = await this.markModel
      .find(filter)
      .populate('userId', 'nickname avatarUrl')
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .exec();

    const items = marks.map((mark) => {
      const user = mark.userId as any;
      // 计算距离
      const distance = this.calculateDistance(
        latitude,
        longitude,
        mark.location.latitude,
        mark.location.longitude,
      );

      return {
        id: mark._id.toString(),
        userId: user?._id?.toString() || mark.userId.toString(),
        userNickname: user?.nickname || '匿名用户',
        userAvatar: user?.avatarUrl || '',
        tagId: mark.tagId.toString(),
        tagName: mark.tagName,
        tagColor: mark.tagColor,
        location: mark.location,
        comment: mark.comment,
        rating: mark.rating,
        pricePerPerson: mark.pricePerPerson,
        photos: mark.photos,
        distance: Math.round(distance),
        createdAt: mark.createdAt,
      };
    });

    const result = { items, total };
    await this.cacheManager.set(cacheKey, result, 60); // 缓存1分钟
    return result;
  }

  /** 获取用户的标记列表 */
  async findByUser(
    userId: string,
    query: { tagName?: string; page?: number; pageSize?: number; keyword?: string },
  ): Promise<{ items: any[]; total: number }> {
    const { tagName, page = 1, pageSize = 20, keyword } = query;

    const filter: any = {
      userId: new Types.ObjectId(userId),
      isActive: true,
    };

    if (tagName) {
      filter.tagName = tagName;
    }

    if (keyword) {
      filter.$or = [
        { 'location.name': { $regex: keyword, $options: 'i' } },
        { 'location.address': { $regex: keyword, $options: 'i' } },
        { comment: { $regex: keyword, $options: 'i' } },
      ];
    }

    const total = await this.markModel.countDocuments(filter);
    const marks = await this.markModel
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .exec();

    const items = marks.map((mark) => ({
      id: mark._id.toString(),
      tagId: mark.tagId.toString(),
      tagName: mark.tagName,
      tagColor: mark.tagColor,
      location: mark.location,
      comment: mark.comment,
      rating: mark.rating,
      pricePerPerson: mark.pricePerPerson,
      photos: mark.photos,
      isPublic: mark.isPublic,
      createdAt: mark.createdAt,
    }));

    return { items, total };
  }

  /** 更新标记 */
  async update(userId: string, markId: string, dto: UpdateMarkDto): Promise<MarkDocument | null> {
    const mark = await this.markModel.findOne({ _id: markId, userId });
    if (!mark) return null;

    if (dto.tagId && Types.ObjectId.isValid(dto.tagId)) {
      const tags = await this.tagService.getUserTags(userId);
      const found = tags.find((t) => t._id.toString() === dto.tagId);
      if (found) {
        dto['tagName'] = found.name;
        dto['tagColor'] = found.color;
      }
    }

    Object.assign(mark, dto);
    const updated = await mark.save();
    await this.clearNearbyCache();
    return updated;
  }

  /** 删除标记（软删除） */
  async delete(userId: string, markId: string): Promise<boolean> {
    const result = await this.markModel.findOneAndUpdate(
      { _id: markId, userId },
      { isActive: false },
    );
    if (result) {
      await this.userService.decrementMarkCount(userId);
      await this.clearNearbyCache();
      return true;
    }
    return false;
  }

  /** 计算两点距离（米），Haversine 公式 */
  private calculateDistance(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ): number {
    const R = 6371000; // 地球半径（米）
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private async clearNearbyCache(): Promise<void> {
    // 简单实现：清除所有附近缓存（生产环境应使用 Redis keys 模式匹配）
    // 这里由于 cache-manager 限制，我们依赖缓存过期时间自动失效
  }
}
