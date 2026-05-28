import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Tag, TagDocument } from './schemas/tag.schema';

const DEFAULT_TAGS = [
  { name: '好吃', color: '#FF6B6B', icon: '😋', isDefault: true },
  { name: '难吃', color: '#9E9E9E', icon: '👎', isDefault: true },
  { name: '想去', color: '#FFA726', icon: '⭐', isDefault: true },
  { name: '去过', color: '#42A5F5', icon: '✅', isDefault: true },
];

@Injectable()
export class TagService implements OnModuleInit {
  constructor(
    @InjectModel(Tag.name) private tagModel: Model<TagDocument>,
  ) {}

  async onModuleInit() {
    // 确保默认标签存在（使用一个系统用户ID）
    const systemUserId = '000000000000000000000000';
    for (const tag of DEFAULT_TAGS) {
      await this.tagModel.findOneAndUpdate(
        { name: tag.name, isDefault: true },
        { ...tag, userId: systemUserId as any },
        { upsert: true, new: true },
      );
    }
  }

  /** 获取默认标签 */
  async getDefaultTags(): Promise<TagDocument[]> {
    return this.tagModel.find({ isDefault: true, isActive: true }).exec();
  }

  /** 获取用户的所有标签（默认 + 自定义） */
  async getUserTags(userId: string): Promise<TagDocument[]> {
    const defaultTags = await this.getDefaultTags();
    const customTags = await this.tagModel
      .find({ userId, isDefault: false, isActive: true })
      .sort({ useCount: -1 })
      .exec();
    return [...defaultTags, ...customTags];
  }

  /** 创建自定义标签 */
  async createTag(
    userId: string,
    data: { name: string; color?: string; icon?: string },
  ): Promise<TagDocument> {
    // 检查是否已存在同名标签
    const existing = await this.tagModel.findOne({
      userId,
      name: data.name,
      isActive: true,
    });
    if (existing) {
      return existing;
    }
    const tag = new this.tagModel({
      name: data.name,
      color: data.color || '#FF6B6B',
      icon: data.icon || '📍',
      userId,
      isDefault: false,
    });
    return tag.save();
  }

  /** 删除自定义标签（软删除） */
  async deleteTag(userId: string, tagId: string): Promise<boolean> {
    const result = await this.tagModel.findOneAndUpdate(
      { _id: tagId, userId, isDefault: false },
      { isActive: false },
    );
    return !!result;
  }

  /** 增加标签使用次数 */
  async incrementUseCount(tagId: string): Promise<void> {
    await this.tagModel.findByIdAndUpdate(tagId, { $inc: { useCount: 1 } });
  }

  /** 根据名称查找标签 */
  async findByName(name: string, userId: string): Promise<TagDocument | null> {
    return this.tagModel.findOne({
      name,
      $or: [{ userId }, { isDefault: true }],
      isActive: true,
    }).exec();
  }
}
