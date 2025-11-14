import {
  ReactNode,
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  borrowBookTransaction,
  fetchBooks,
  fetchBorrowedBookIds,
  returnBookTransaction,
} from "@/services/library-service";
import { Book } from "@/types/book";

type LibraryContextValue = {
  books: Book[];
  borrowedBookIds: string[];
  isLoadingLibrary: boolean;
  isRefreshingLibrary: boolean;
  isBorrowingBook: boolean;
  isReturningBook: boolean;
  lastErrorMessage: string | null;
  borrowLimit: number;
  borrowBook: (bookId: string) => Promise<void>;
  returnBook: (bookId: string) => Promise<void>;
  refreshLibrary: () => Promise<void>;
  clearErrorMessage: () => void;
};

export type { LibraryContextValue };

const LibraryContext = createContext<LibraryContextValue | undefined>(
  undefined
);

type LibraryProviderProperties = {
  children: ReactNode;
};

export function LibraryProvider({ children }: LibraryProviderProperties) {
  const borrowLimit = 3;
  const [books, setBooks] = useState<Book[]>([]);
  const [borrowedBookIds, setBorrowedBookIds] = useState<string[]>([]);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(true);
  const [isRefreshingLibrary, setIsRefreshingLibrary] = useState(false);
  const [isBorrowingBook, setIsBorrowingBook] = useState(false);
  const [isReturningBook, setIsReturningBook] = useState(false);
  const [lastErrorMessage, setLastErrorMessage] = useState<string | null>(null);

  const loadLibrary = useCallback(async () => {
    setIsLoadingLibrary(true);

    try {
      const [bookCollection, borrowedIds] = await Promise.all([
        fetchBooks(),
        fetchBorrowedBookIds(),
      ]);

      setBooks(bookCollection);
      setBorrowedBookIds(borrowedIds);
    } catch (error) {
      if (error instanceof Error) {
        setLastErrorMessage(error.message);
      } else {
        setLastErrorMessage("Unable to load the library data");
      }
    } finally {
      setIsLoadingLibrary(false);
    }
  }, []);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const refreshLibrary = useCallback(async () => {
    setIsRefreshingLibrary(true);

    try {
      const [bookCollection, borrowedIds] = await Promise.all([
        fetchBooks(),
        fetchBorrowedBookIds(),
      ]);

      setBooks(bookCollection);
      setBorrowedBookIds(borrowedIds);
    } catch (error) {
      if (error instanceof Error) {
        setLastErrorMessage(error.message);
      } else {
        setLastErrorMessage("Unable to refresh the library data");
      }
    } finally {
      setIsRefreshingLibrary(false);
    }
  }, []);

  const borrowBook = useCallback(
    async (bookId: string) => {
      if (borrowedBookIds.length >= borrowLimit) {
        throw new Error("You cannot borrow more than three books");
      }

      setIsBorrowingBook(true);
      setLastErrorMessage(null);

      try {
        const result = await borrowBookTransaction(bookId);

        setBorrowedBookIds(result.borrowedBookIds);
        setBooks((previousBooks) => {
          const nextBooks = previousBooks.map((book) => {
            if (book.id === bookId) {
              return result.book;
            }

            return book;
          });

          return nextBooks;
        });
      } catch (error) {
        if (error instanceof Error) {
          setLastErrorMessage(error.message);
          throw error;
        }

        const fallbackError = new Error("Unable to borrow this book right now");
        setLastErrorMessage(fallbackError.message);

        throw fallbackError;
      } finally {
        setIsBorrowingBook(false);
      }
    },
    [borrowLimit, borrowedBookIds]
  );

  const returnBook = useCallback(async (bookId: string) => {
    setIsReturningBook(true);
    setLastErrorMessage(null);

    try {
      const result = await returnBookTransaction(bookId);

      setBorrowedBookIds(result.borrowedBookIds);
      setBooks((previousBooks) => {
        const nextBooks = previousBooks.map((book) => {
          if (book.id === bookId) {
            return result.book;
          }

          return book;
        });

        return nextBooks;
      });
    } catch (error) {
      if (error instanceof Error) {
        setLastErrorMessage(error.message);
        throw error;
      }

      const fallbackError = new Error("Unable to return this book right now");
      setLastErrorMessage(fallbackError.message);

      throw fallbackError;
    } finally {
      setIsReturningBook(false);
    }
  }, []);

  const clearErrorMessage = useCallback(() => {
    setLastErrorMessage(null);
  }, []);

  const value = useMemo(() => {
    return {
      books,
      borrowedBookIds,
      isLoadingLibrary,
      isRefreshingLibrary,
      isBorrowingBook,
      isReturningBook,
      lastErrorMessage,
      borrowLimit,
      borrowBook,
      returnBook,
      refreshLibrary,
      clearErrorMessage,
    };
  }, [
    books,
    borrowedBookIds,
    isLoadingLibrary,
    isRefreshingLibrary,
    isBorrowingBook,
    isReturningBook,
    lastErrorMessage,
    borrowLimit,
    borrowBook,
    returnBook,
    refreshLibrary,
    clearErrorMessage,
  ]);

  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}

export { LibraryContext };
