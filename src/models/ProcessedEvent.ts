import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IProcessedEvent extends Document {
  eventId: string;
  processedAt: Date;
}

const ProcessedEventSchema: Schema = new Schema(
  {
    eventId: { type: String, required: true, unique: true },
    processedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const ProcessedEvent: Model<IProcessedEvent> =
  mongoose.models.ProcessedEvent ||
  mongoose.model<IProcessedEvent>('ProcessedEvent', ProcessedEventSchema);

export default ProcessedEvent;
