import { Alert, FlatList, ListRenderItemInfo, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCallback, useMemo } from 'react';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';

import { useLibrary } from '@/hooks/use-library';
import { Book } from '@/types/book';

function BorrowedBookCard({
  book,
  onReturn,
  isProcessing,
}: {
  book: Book;
  onReturn: (bookId: string) => void;
  isProcessing: boolean;
}) {
  const handleReturnPress = useCallback(() => {
    onReturn(book.id);
  }, [book.id, onReturn]);

  let bookThumbnail = (
    <View className="items-center justify-center rounded-3xl bg-highlight" style={{ width: 80, height: 112 }}>
      <Feather name="book" size={24} color="#cbd5f5" />
    </View>
  );

  if (book.coverUrl) {
    bookThumbnail = (
      <Image
        source={{ uri: book.coverUrl }}
        contentFit="cover"
        className="bg-highlight"
        style={{ width: 80, height: 112, borderRadius: 24 }}
      />
    );
  }

  let statusLabel = 'Borrowed';

  if (book.availableCopies === 0) {
    statusLabel = 'Awaiting return';
  }

  let statusClass = 'text-warning';

  if (book.availableCopies > 0) {
    statusClass = 'text-success';
  }

  let returnButtonLabel = isProcessing ? 'Processing...' : 'Return';
  const returnIconColor = isProcessing ? '#64748b' : '#ffffff';

  return (
    <View className="flex-row items-center gap-4 rounded-3xl bg-surface p-4">
      {bookThumbnail}
      <View className="flex-1">
        <Text className="text-lg font-semibold text-white">{book.title}</Text>
        <Text className="mt-1 text-sm text-neutral">by {book.author}</Text>
        <Text className="mt-3 text-xs uppercase tracking-wide text-neutral">{book.category}</Text>
        <Text className={`mt-2 text-xs uppercase tracking-wide ${statusClass}`}>{statusLabel}</Text>
      </View>
      <TouchableOpacity onPress={handleReturnPress} disabled={isProcessing} className="rounded-full border border-highlight px-4 py-2" activeOpacity={0.85}>
        <View className="flex-row items-center justify-center gap-2">
          <Feather name="rotate-ccw" size={16} color={returnIconColor} />
          <Text className="text-xs font-semibold uppercase tracking-wide text-white">{returnButtonLabel}</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

export default function BorrowedScreen() {
  const router = useRouter();
  const {
    books,
    borrowedBookIds,
    returnBook,
    refreshLibrary,
    isRefreshingLibrary,
    isReturningBook,
    lastErrorMessage,
    clearErrorMessage,
  } = useLibrary();

  const borrowedBooks = useMemo(() => {
    const matchedBooks = books.filter((book) => borrowedBookIds.includes(book.id));

    return matchedBooks;
  }, [books, borrowedBookIds]);

  const handleReturnBook = useCallback(
    async (bookId: string) => {
      try {
        await returnBook(bookId);
        Alert.alert('Return complete', 'Thank you for keeping the library tidy.');
      } catch (error) {
        let message = 'Unable to return this book.';

        if (error instanceof Error) {
          message = error.message;
        }

        Alert.alert('Return unavailable', message);
      }
    },
    [returnBook],
  );

  const handleNavigateHome = useCallback(() => {
    router.push('/');
  }, [router]);

  const handleRefresh = useCallback(async () => {
    await refreshLibrary();
  }, [refreshLibrary]);

  const renderBorrowedBook = useCallback(
    ({ item }: ListRenderItemInfo<Book>) => {
      return <BorrowedBookCard book={item} onReturn={handleReturnBook} isProcessing={isReturningBook} />;
    },
    [handleReturnBook, isReturningBook],
  );

  const keyExtractor = useCallback((book: Book) => {
    return book.id;
  }, []);

  let emptyState: JSX.Element | null = null;

  if (borrowedBooks.length === 0) {
    emptyState = (
      <View className="items-center justify-center rounded-3xl border border-dashed border-highlight bg-transparent py-24">
        <Text className="text-base text-neutral">You have not borrowed any books yet.</Text>
        <TouchableOpacity onPress={handleNavigateHome} className="mt-6 rounded-full bg-primary px-6 py-3" activeOpacity={0.85}>
          <View className="flex-row items-center justify-center gap-2">
            <Feather name="compass" size={16} color="#0f172a" />
            <Text className="text-sm font-semibold text-canvas">Discover books</Text>
          </View>
        </TouchableOpacity>
      </View>
    );
  }

  let errorBanner: JSX.Element | null = null;

  if (lastErrorMessage) {
    errorBanner = (
      <View className="mb-4 rounded-3xl border border-danger/30 bg-danger/10 p-4">
        <View className="flex-row items-center justify-between">
          <Text className="flex-1 text-sm text-danger">{lastErrorMessage}</Text>
          <TouchableOpacity onPress={clearErrorMessage} className="ml-4 rounded-full bg-danger/20 px-3 py-1" activeOpacity={0.85}>
            <View className="flex-row items-center gap-1.5">
              <Feather name="x-circle" size={14} color="#ef4444" />
              <Text className="text-xs font-semibold uppercase tracking-wide text-danger">Dismiss</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <View className="flex-row items-center justify-between px-6 pt-6">
        <TouchableOpacity onPress={router.back} className="rounded-full bg-highlight px-5 py-3" activeOpacity={0.85}>
          <View className="flex-row items-center gap-2">
            <Feather name="arrow-left" size={16} color="#ffffff" />
            <Text className="text-sm font-semibold text-white">Back</Text>
          </View>
        </TouchableOpacity>
        <View className="flex-1 px-6">
          <Text className="text-xs uppercase tracking-[0.3em] text-primary text-right">Borrowed shelf</Text>
          <Text className="mt-1 text-right text-2xl font-semibold text-white">Manage your queue</Text>
        </View>
      </View>
      <View className="mt-6 px-6">
        <Text className="text-sm text-neutral">
          Keep an eye on due titles and return them when you are ready for something new.
        </Text>
      </View>
      <View className="mt-6 flex-1 px-6 pb-6">
        {errorBanner}
        <FlatList
          data={borrowedBooks}
          renderItem={renderBorrowedBook}
          keyExtractor={keyExtractor}
          ItemSeparatorComponent={() => <View className="h-4" />}
          ListEmptyComponent={emptyState}
          refreshing={isRefreshingLibrary}
          onRefresh={handleRefresh}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 48 }}
        />
      </View>
    </SafeAreaView>
  );
}

