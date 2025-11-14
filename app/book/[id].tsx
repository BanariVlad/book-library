import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMemo } from 'react';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';

import { useLibrary } from '@/hooks/use-library';

export default function BookDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { books, borrowedBookIds, borrowBook, returnBook, borrowLimit, isBorrowingBook, isReturningBook } = useLibrary();

  const limit = borrowLimit;

  const selectedBook = useMemo(() => {
    const book = books.find((item) => item.id === id);

    return book;
  }, [books, id]);

  if (!selectedBook) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-canvas px-6">
        <Text className="text-lg font-semibold text-white">This book is no longer available.</Text>
        <TouchableOpacity onPress={() => router.replace('/')} className="mt-6 rounded-full bg-primary px-6 py-3" activeOpacity={0.85}>
          <View className="flex-row items-center justify-center gap-2">
            <Feather name="home" size={16} color="#0f172a" />
            <Text className="text-sm font-semibold text-canvas">Back to library</Text>
          </View>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const isBorrowed = borrowedBookIds.includes(selectedBook.id);
  const borrowedCount = borrowedBookIds.length;
  const isBorrowLimitReached = borrowedCount >= borrowLimit;
  const hasCopiesAvailable = selectedBook.availableCopies > 0;

  let availabilityTone = 'text-success';

  if (!hasCopiesAvailable) {
    availabilityTone = 'text-danger';
  }

  if (hasCopiesAvailable && selectedBook.availableCopies <= 2) {
    availabilityTone = 'text-warning';
  }

  const handleBorrowPress = async () => {
    try {
      await borrowBook(selectedBook.id);
      Alert.alert('Success', 'The book has been added to your borrowed list.');
    } catch (error) {
      let message = 'Unable to borrow this book.';

      if (error instanceof Error) {
        message = error.message;
      }

      Alert.alert('Borrowing unavailable', message);
    }
  };

  const handleReturnPress = async () => {
    try {
      await returnBook(selectedBook.id);
      Alert.alert('Returned', 'The book was returned successfully.');
    } catch (error) {
      let message = 'Unable to return this book.';

      if (error instanceof Error) {
        message = error.message;
      }

      Alert.alert('Return unavailable', message);
    }
  };

  let primaryActionLabel = 'Borrow to read';
  let primaryActionDisabled = false;

  if (isBorrowed) {
    primaryActionLabel = 'Already borrowed';
    primaryActionDisabled = true;
  }

  if (!hasCopiesAvailable) {
    primaryActionLabel = 'Unavailable at the moment';
    primaryActionDisabled = true;
  }

  if (isBorrowLimitReached && !isBorrowed) {
    primaryActionLabel = `Limit of ${limit} books reached`;
    primaryActionDisabled = true;
  }

  const isBorrowingInProgress = isBorrowingBook;
  const isReturningInProgress = isReturningBook && isBorrowed;

  let primaryActionContainerClass = 'flex-1 rounded-full bg-primary px-6 py-4';

  if (primaryActionDisabled) {
    primaryActionContainerClass = 'flex-1 rounded-full bg-highlight px-6 py-4';
  }

  let primaryActionTextClass = 'text-center text-sm font-semibold text-canvas';

  if (primaryActionDisabled) {
    primaryActionTextClass = 'text-center text-sm font-semibold text-neutral';
  }

  let primaryActionDisplayLabel = primaryActionLabel;

  if (isBorrowingInProgress) {
    primaryActionDisplayLabel = 'Processing...';
  }

  let bookCover = (
    <View className="items-center justify-center rounded-3xl bg-highlight" style={{ width: "100%", height: 256 }}>
      <Feather name="book-open" size={40} color="#cbd5f5" />
    </View>
  );

  if (selectedBook.coverUrl) {
    bookCover = (
      <Image
        source={{ uri: selectedBook.coverUrl }}
        contentFit="cover"
        className="bg-highlight"
        style={{ width: "100%", height: 256, borderRadius: 24 }}
      />
    );
  }

  let tagSection: JSX.Element | null = null;

  if (selectedBook.tags.length > 0) {
    tagSection = (
      <View className="mt-6 flex-row flex-wrap gap-2">
        {selectedBook.tags.map((tag) => {
          return (
            <View key={tag} className="rounded-full border border-highlight bg-transparent px-4 py-2">
              <Text className="text-xs uppercase tracking-wide text-neutral">{tag}</Text>
            </View>
          );
        })}
      </View>
    );
  }

  let pageCountSection: JSX.Element | null = null;

  if (selectedBook.pageCount) {
    pageCountSection = (
      <Text className="mt-4 text-xs uppercase tracking-wide text-neutral">{selectedBook.pageCount} pages</Text>
    );
  }

  let publishedAtSection: JSX.Element | null = null;

  if (selectedBook.publishedAt) {
    publishedAtSection = (
      <Text className="mt-2 text-xs uppercase tracking-wide text-neutral">Published {selectedBook.publishedAt}</Text>
    );
  }

  const isReturnDisabled = !isBorrowed || isReturningInProgress;
  let returnButtonLabel = 'Return';

  if (isReturningInProgress) {
    returnButtonLabel = '...';
  }

  let primaryActionIconColor = '#0f172a';

  if (primaryActionDisabled) {
    primaryActionIconColor = '#94a3b8';
  }

  let returnButtonIconColor = '#ffffff';

  if (isReturnDisabled) {
    returnButtonIconColor = '#64748b';
  }

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 48 }}>
        <TouchableOpacity onPress={router.back} className="mb-6 self-start rounded-full bg-highlight px-5 py-3" activeOpacity={0.85}>
          <View className="flex-row items-center gap-2">
            <Feather name="arrow-left" size={16} color="#ffffff" />
            <Text className="text-sm font-semibold text-white">Back</Text>
          </View>
        </TouchableOpacity>
        {bookCover}
        <View className="mt-8">
          <Text className="text-xs uppercase tracking-[0.3em] text-primary">{selectedBook.category}</Text>
          <Text className="mt-2 text-3xl font-semibold text-white">{selectedBook.title}</Text>
          <Text className="mt-2 text-base text-neutral">by {selectedBook.author}</Text>
          <Text className={`mt-4 text-sm ${availabilityTone}`}>
            {selectedBook.availableCopies} of {selectedBook.totalCopies} copies available
          </Text>
        </View>
        <View className="mt-6 rounded-3xl border border-highlight bg-surface p-6">
          <Text className="text-sm text-white">{selectedBook.description}</Text>
          {pageCountSection}
          {publishedAtSection}
        </View>
        {tagSection}
        <View className="mt-10 flex-row gap-3">
          <TouchableOpacity
            onPress={handleBorrowPress}
            disabled={primaryActionDisabled || isBorrowingInProgress}
            className={primaryActionContainerClass}
            activeOpacity={0.85}
          >
            <View className="flex-row items-center justify-center gap-2">
              <Feather name="bookmark-plus" size={18} color={primaryActionIconColor} />
              <Text className={primaryActionTextClass}>{primaryActionDisplayLabel}</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleReturnPress}
            disabled={isReturnDisabled}
            className="flex-row items-center justify-center gap-2 rounded-full border border-highlight bg-transparent px-4 py-3"
            activeOpacity={0.85}
          >
            <Feather name="rotate-ccw" size={16} color={returnButtonIconColor} />
            <Text className="text-xs font-semibold uppercase tracking-wide text-white">{returnButtonLabel}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

