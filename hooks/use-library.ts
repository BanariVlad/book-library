import { useContext } from 'react';

import { LibraryContext, LibraryContextValue } from '@/providers/library-provider';

export function useLibrary(): LibraryContextValue {
  const context = useContext(LibraryContext);

  if (!context) {
    throw new Error('useLibrary must be used inside LibraryProvider');
  }

  return context;
}

