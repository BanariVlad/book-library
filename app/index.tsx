import { ActivityIndicator, FlatList, ListRenderItemInfo, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCallback, useMemo } from 'react';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';

import { useLibrary } from '@/hooks/use-library';
import { Book } from '@/types/book';

function BookCard({ book, onPress }: { book: Book; onPress: (bookId: string) => void }) {
  const handlePress = useCallback(() => {
    onPress(book.id);
  }, [book.id, onPress]);

  let availabilityLabel = 'Available now';
  let availabilityClass = 'text-success';

  if (book.availableCopies === 0) {
    availabilityLabel = 'Currently unavailable';
    availabilityClass = 'text-danger';
  }

  if (book.availableCopies > 0 && book.availableCopies <= 2) {
    availabilityLabel = 'Limited availability';
    availabilityClass = 'text-warning';
  }

  let bookThumbnail = (
    <View className="items-center justify-center rounded-3xl bg-highlight" style={{ width: 112, height: 144 }}>
      <Feather name="book-open" size={28} color="#cbd5f5" />
    </View>
  );

  if (book.coverUrl) {
    bookThumbnail = (
      <Image
        source={{ uri: book.coverUrl }}
        contentFit="cover"
        className="bg-highlight"
        style={{ width: 112, height: 144, borderRadius: 24 }}
      />
    );
  }

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.85} className="overflow-hidden rounded-3xl bg-surface p-4">
      <View className="flex-row gap-4">
        {bookThumbnail}
        <View className="flex-1 justify-between">
          <View>
            <Text className="text-lg font-semibold text-white">{book.title}</Text>
            <Text className="mt-1 text-sm text-neutral">by {book.author}</Text>
            <Text className="mt-4 text-sm text-white">{book.category}</Text>
          </View>
          <View className="mt-4 flex-row items-center justify-between">
            <Text className={`text-xs uppercase tracking-wide ${availabilityClass}`}>{availabilityLabel}</Text>
            <Text className="text-xs text-neutral">
              {book.availableCopies} of {book.totalCopies} copies
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function BookListScreen() {
  const router = useRouter();
  const {
    books,
    borrowedBookIds,
    isLoadingLibrary,
    isRefreshingLibrary,
    refreshLibrary,
    borrowLimit,
    lastErrorMessage,
    clearErrorMessage,
  } = useLibrary();

  const borrowedCount = borrowedBookIds.length;

  let borrowedStatusClass = 'text-secondary';

  if (borrowedCount === borrowLimit) {
    borrowedStatusClass = 'text-danger';
  }

  if (borrowedCount > 0 && borrowedCount < borrowLimit) {
    borrowedStatusClass = 'text-warning';
  }

  const handlePressBook = useCallback(
    (bookId: string) => {
      router.push({
        pathname: '/book/[id]',
        params: { id: bookId },
      });
    },
    [router],
  );

  const handlePressBorrowed = useCallback(() => {
    router.push('/borrowed');
  }, [router]);

  const handleRefresh = useCallback(async () => {
    await refreshLibrary();
  }, [refreshLibrary]);

  const renderBookItem = useCallback(
    ({ item }: ListRenderItemInfo<Book>) => {
      return <BookCard book={item} onPress={handlePressBook} />;
    },
    [handlePressBook],
  );

  const bookKeyExtractor = useCallback((book: Book) => {
    return book.id;
  }, []);

  let listEmptyComponent: JSX.Element | null = null;

  if (!isLoadingLibrary) {
    listEmptyComponent = (
      <View className="items-center justify-center py-24">
        <Text className="text-sm text-neutral">No books available at the moment.</Text>
      </View>
    );
  }

  let errorBanner: JSX.Element | null = null;

  if (lastErrorMessage) {
    errorBanner = (
      <View className="mx-6 mb-4 rounded-3xl border border-danger/30 bg-danger/10 p-4">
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

  let headerDescription = 'Discover thoughtful reads tailored for curious minds.';

  if (borrowedCount === 0) {
    headerDescription = 'Start your next literary journey.';
  }

  if (borrowedCount > 0) {
    headerDescription = 'Keep track of your borrowed collection with ease.';
  }

  const refreshControl = useMemo(() => {
    return <RefreshControl refreshing={isRefreshingLibrary} onRefresh={handleRefresh} tintColor="#38bdf8" />;
  }, [handleRefresh, isRefreshingLibrary]);

  let listSection: JSX.Element;

  if (isLoadingLibrary && books.length === 0) {
    listSection = (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color="#38bdf8" />
      </View>
    );
  } else {
    listSection = (
      <FlatList
        data={books}
        renderItem={renderBookItem}
        keyExtractor={bookKeyExtractor}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 16,
          paddingBottom: 48,
          gap: 16,
        }}
        refreshControl={refreshControl}
        ListEmptyComponent={listEmptyComponent}
        showsVerticalScrollIndicator={false}
      />
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <View className="px-6 pt-6">
        <Text className="text-xs uppercase tracking-[0.3em] text-primary">BookLibrary</Text>
        <Text className="mt-2 text-3xl font-semibold text-white">Browse curated titles</Text>
        <Text className="mt-3 text-base text-neutral">{headerDescription}</Text>
      </View>
      <View className="mt-6 flex-row items-center justify-between px-6">
        <View>
          <Text className="text-xs uppercase tracking-wide text-neutral">Borrowed</Text>
          <Text className={`mt-1 text-sm font-semibold ${borrowedStatusClass}`}>
            {borrowedCount} of {borrowLimit} books
          </Text>
        </View>
        <TouchableOpacity onPress={handlePressBorrowed} className="rounded-full bg-primary px-4 py-2" activeOpacity={0.85}>
          <View className="flex-row items-center justify-center gap-2">
            <Feather name="bookmark" size={16} color="#0f172a" />
            <Text className="text-sm font-semibold text-canvas">View borrowed</Text>
          </View>
        </TouchableOpacity>
      </View>
      {errorBanner}
      <View className="flex-1 px-0">{listSection}</View>
    </SafeAreaView>
  );
}

