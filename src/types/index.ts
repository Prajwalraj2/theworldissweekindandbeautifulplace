export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  parentId?: string | null;
  order?: number;
  isActive?: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  parent?: Category | null;
  children?: Category[];
  _count?: {
    videos?: number;
    children?: number;
  };
}

export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
}

export interface Video {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  videoUrl?: string | null;
  thumbnailUrl?: string | null;
  duration?: number | null;
  fileSize?: bigint | number | null;
  originalFileName?: string | null;
  status: 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED' | 'ARCHIVED';
  processingError?: string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  publishedAt?: Date | string | null;
  createdById?: string | null;
  categories?: CategorySummary[];
}

export interface ApiResponse<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  meta: {
    total?: number;
    limit: number;
    hasMore: boolean;
    nextCursor?: string;
  };
}

export type ApiResult<T> = ApiResponse<T> | ApiError;
