import mongoose from 'mongoose';

const transitiveItemSchema = new mongoose.Schema(
  {
    file: { type: String, required: true },
    depth: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const affectedAreaSchema = new mongoose.Schema(
  {
    file: { type: String, required: true },
    reason: { type: String, required: true },
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema(
  {
    scan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Scan',
      required: true,
      index: true,
    },
    targetFile: {
      type: String,
      required: true,
    },
    blastRadius: {
      direct: [{ type: String }],
      transitive: [transitiveItemSchema],
    },
    risk: {
      type: String,
      enum: ['low', 'medium', 'high'],
      required: true,
    },
    ai: {
      summary: { type: String, default: '' },
      affectedAreas: [affectedAreaSchema],
      testsToRun: [{ type: String }],
      suggestions: [{ type: String }],
    },
    source: {
      type: String,
      enum: ['llm', 'fallback'],
      required: true,
    },
  },
  { timestamps: true }
);

export const Analysis = mongoose.model('Analysis', analysisSchema);
