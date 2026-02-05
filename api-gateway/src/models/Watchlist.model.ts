import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IWatchlistItem {
  symbol: string;
  addedAt: Date;
  notes?: string;
}

export interface IWatchlist {
  userId: Types.ObjectId;
  name: string;
  items: IWatchlistItem[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IWatchlistDocument extends IWatchlist, Document {}

const watchlistItemSchema = new Schema<IWatchlistItem>(
  {
    symbol: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { _id: false }
);

const watchlistSchema = new Schema<IWatchlistDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    items: {
      type: [watchlistItemSchema],
      default: [],
      validate: {
        validator: function (items: IWatchlistItem[]) {
          // Limit to 100 items per watchlist
          return items.length <= 100;
        },
        message: 'Watchlist cannot have more than 100 items',
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound index for user's watchlists
watchlistSchema.index({ userId: 1, name: 1 }, { unique: true });

export const Watchlist = mongoose.model<IWatchlistDocument>(
  'Watchlist',
  watchlistSchema
);
