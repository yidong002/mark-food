import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async findByOpenid(openid: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ openid }).exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }

  async create(openid: string, data?: { nickname?: string; avatarUrl?: string }): Promise<UserDocument> {
    const user = new this.userModel({
      openid,
      nickname: data?.nickname || `美食家${Date.now().toString(36).slice(-6)}`,
      avatarUrl: data?.avatarUrl || '',
    });
    return user.save();
  }

  async update(
    id: string,
    data: Partial<Pick<User, 'nickname' | 'avatarUrl'>>,
  ): Promise<UserDocument | null> {
    return this.userModel.findByIdAndUpdate(id, data, { new: true }).exec();
  }

  async incrementMarkCount(id: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(id, { $inc: { markCount: 1 } }).exec();
  }

  async decrementMarkCount(id: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(id, { $inc: { markCount: -1 } }).exec();
  }
}
