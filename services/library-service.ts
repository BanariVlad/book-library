import {
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  setDoc,
} from "firebase/firestore";

import { firestore } from "@/services/firebase";
import { Book } from "@/types/book";

export type FirestoreBookRecord = {
  title: string;
  author: string;
  description: string;
  category: string;
  coverUrl?: string;
  pageCount?: number;
  availableCopies: number;
  totalCopies: number;
  tags?: string[];
  publishedAt?: string;
};

type FirestoreUserRecord = {
  borrowedBookIds?: string[];
};

type BorrowTransactionResult = {
  borrowedBookIds: string[];
  book: Book;
};

const booksCollectionKey = "books";
const usersCollectionKey = "users";
const defaultUserDocumentId = "defaultUser";

function mapFirestoreBookData(
  bookId: string,
  bookData: FirestoreBookRecord
): Book {
  return {
    id: bookId,
    title: bookData.title,
    author: bookData.author,
    description: bookData.description,
    category: bookData.category,
    coverUrl: bookData.coverUrl,
    pageCount: bookData.pageCount,
    availableCopies: bookData.availableCopies,
    totalCopies: bookData.totalCopies,
    tags: bookData.tags ?? [],
    publishedAt: bookData.publishedAt,
  };
}

async function ensureUserDocument(): Promise<string[]> {
  const userReference = doc(
    firestore,
    usersCollectionKey,
    defaultUserDocumentId
  );
  const userSnapshot = await getDoc(userReference);

  if (!userSnapshot.exists()) {
    await setDoc(userReference, { borrowedBookIds: [] });

    return [];
  }

  const userData = userSnapshot.data() as FirestoreUserRecord;
  const borrowedBookIds = Array.isArray(userData.borrowedBookIds)
    ? userData.borrowedBookIds
    : [];

  return borrowedBookIds;
}

export async function fetchBooks(): Promise<Book[]> {
  const booksReference = collection(firestore, booksCollectionKey);
  const booksSnapshot = await getDocs(booksReference);
  const books = booksSnapshot.docs.map((documentSnapshot) => {
    const bookData = documentSnapshot.data() as FirestoreBookRecord;

    return mapFirestoreBookData(documentSnapshot.id, bookData);
  });

  return books;
}

export async function fetchBorrowedBookIds(): Promise<string[]> {
  const borrowedBookIds = await ensureUserDocument();

  return borrowedBookIds;
}

export async function borrowBookTransaction(
  bookId: string
): Promise<BorrowTransactionResult> {
  const result = await runTransaction(firestore, async (transaction) => {
    const userReference = doc(
      firestore,
      usersCollectionKey,
      defaultUserDocumentId
    );
    const bookReference = doc(firestore, booksCollectionKey, bookId);
    const userSnapshot = await transaction.get(userReference);
    let borrowedBookIds: string[] = [];

    if (userSnapshot.exists()) {
      const userData = userSnapshot.data() as FirestoreUserRecord;

      if (Array.isArray(userData.borrowedBookIds)) {
        borrowedBookIds = [...userData.borrowedBookIds];
      }
    } else {
      transaction.set(userReference, { borrowedBookIds: [] });
    }

    if (borrowedBookIds.includes(bookId)) {
      throw new Error("You already borrowed this book");
    }

    if (borrowedBookIds.length >= 3) {
      throw new Error("You cannot borrow more than three books");
    }

    const bookSnapshot = await transaction.get(bookReference);

    if (!bookSnapshot.exists()) {
      throw new Error("Book not found");
    }

    const bookData = bookSnapshot.data() as FirestoreBookRecord;
    const availableCopies = bookData.availableCopies ?? 0;

    if (availableCopies <= 0) {
      throw new Error("No copies available for borrowing");
    }

    const updatedBorrowedBookIds = [...borrowedBookIds, bookId];
    const updatedBookData: FirestoreBookRecord = {
      ...bookData,
      availableCopies: availableCopies - 1,
    };

    transaction.update(bookReference, {
      availableCopies: updatedBookData.availableCopies,
    });
    transaction.set(
      userReference,
      { borrowedBookIds: updatedBorrowedBookIds },
      { merge: true }
    );

    return {
      borrowedBookIds: updatedBorrowedBookIds,
      book: mapFirestoreBookData(bookId, updatedBookData),
    };
  });

  return result;
}

export async function returnBookTransaction(
  bookId: string
): Promise<BorrowTransactionResult> {
  const result = await runTransaction(firestore, async (transaction) => {
    const userReference = doc(
      firestore,
      usersCollectionKey,
      defaultUserDocumentId
    );
    const bookReference = doc(firestore, booksCollectionKey, bookId);
    const userSnapshot = await transaction.get(userReference);

    if (!userSnapshot.exists()) {
      throw new Error("User record not found");
    }

    const userData = userSnapshot.data() as FirestoreUserRecord;
    const borrowedBookIds = Array.isArray(userData.borrowedBookIds)
      ? userData.borrowedBookIds
      : [];

    if (!borrowedBookIds.includes(bookId)) {
      throw new Error("Book is not currently borrowed");
    }

    const bookSnapshot = await transaction.get(bookReference);

    if (!bookSnapshot.exists()) {
      throw new Error("Book not found");
    }

    const bookData = bookSnapshot.data() as FirestoreBookRecord;
    const updatedBorrowedBookIds = borrowedBookIds.filter(
      (borrowedBookId) => borrowedBookId !== bookId
    );
    const updatedBookData: FirestoreBookRecord = {
      ...bookData,
      availableCopies: bookData.availableCopies + 1,
    };

    transaction.update(bookReference, {
      availableCopies: updatedBookData.availableCopies,
    });
    transaction.update(userReference, {
      borrowedBookIds: updatedBorrowedBookIds,
    });

    return {
      borrowedBookIds: updatedBorrowedBookIds,
      book: mapFirestoreBookData(bookId, updatedBookData),
    };
  });

  return result;
}
