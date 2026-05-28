import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type MarkDocument = HydratedDocument<Mark>;

/** 位置信息 */
class Location {
  @Prop({ required: true, type: Number })
  latitude: number;

  @Prop({ required: true, type: Number })
  longitude: number;

  @Prop({ required: true })
  address: string;

  @Prop({ default: '' })
  name: string;
}

@Schema({ timestamps: true })
export class Mark {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Tag', required: true })
  tagId: Types.ObjectId;

  @Prop({ required: true })
  tagName: string;

  @Prop({ default: '#FF6B6B' })
  tagColor: string;

  @Prop({ required: true, type: Location })
  location: Location;

  @Prop({ default: '' })
  comment: string;

  @Prop({ default: 0, min: 0, max: 5 })
  rating: number;

  @Prop({ default: 0 })
  pricePerPerson: number;

  @Prop({ type: [String], default: [] })
  photos: string[];

  @Prop({ default: true })
  isPublic: boolean;

  @Prop({ default: true })
  isActive: boolean;

  // timestamps - 由 Mongoose 自动管理
  createdAt?: Date;
  updatedAt?: Date;
}

export const MarkSchema = SchemaFactory.createForClass(Mark);

// 地理空间索引：用于附近搜索
MarkSchema.index({ 'location.longitude': 1, 'location.latitude': 1 });
// 用户+标签索引
MarkSchema.index({ userId: 1, createdAt: -1 });
// 全文搜索索引
MarkSchema.index({ 'location.name': 'text', 'location.address': 'text', comment: 'text' });
