import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IProvider extends Document {
  providerId: number; // 1 to 8
  name: string;
  quota: number; // monthly quota, starts at 10, decreases with leads
  leadsReceived: number; // count of leads received
  lastAssignedAt: Date | null; // used for fair distribution (round-robin)
}

const ProviderSchema: Schema = new Schema(
  {
    providerId: { type: Number, required: true, unique: true },
    name: { type: String, required: true },
    quota: { type: Number, required: true, default: 10, min: 0 },
    leadsReceived: { type: Number, required: true, default: 0 },
    lastAssignedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const Provider: Model<IProvider> =
  mongoose.models.Provider || mongoose.model<IProvider>('Provider', ProviderSchema);

export default Provider;
