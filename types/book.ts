export type Book = {
  id: string;
  title: string;
  author: string;
  description: string;
  category: string;
  coverUrl?: string;
  pageCount?: number;
  availableCopies: number;
  totalCopies: number;
  tags: string[];
  publishedAt?: string;
};

