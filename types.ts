
export interface Book {
  id: string;
  ownerId: string; // To separate data between different logins
  title: string;
  subtitle?: string;
  author: string;
  isbn?: string;
  genre: string;
  publishedYear?: number;
  status: 'Reading' | 'Finished' | 'Wishlist' | 'Unread';
  rating: number; // 0-5
  summary: string;
  coverUrl?: string;
  dateAdded: string;
  // Location fields
  shelf?: string;
  subShelf?: string;
  // Lending fields
  isLent?: boolean;
  borrowerName?: string;
  borrowerPhone?: string; // New field
  lentDate?: string;
  dueDate?: string;
}

export type View = 'Dashboard' | 'Library' | 'AddBook' | 'Statistics' | 'Shelves' | 'AILibrarian' | 'Settings' | 'BatchScan';

export interface LibraryStats {
  totalBooks: number;
  finishedCount: number;
  readingCount: number;
  wishlistCount: number;
  unreadCount: number;
  lentCount: number;
  genreDistribution: { name: string; value: number }[];
  shelfDistribution: { name: string; value: number }[];
}
