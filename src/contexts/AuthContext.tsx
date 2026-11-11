import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, loginWithGoogle, logout as firebaseLogout, handleFirestoreError, OperationType } from '../lib/firebase.ts';

export interface UserProfile {
  id: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  techId?: string;
  facility?: string;
  createdAt: string;
  updatedAt: string;
}

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  updateTechProfile: (updates: { techId?: string; facility?: string; displayName?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const userDocRef = doc(db, 'users', currentUser.uid);
          const docSnap = await getDoc(userDocRef);

          if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
          } else {
            // First time sign-in: create user profile conforming to security rules
            const now = new Date().toISOString();
            const defaultTechId = `T-${currentUser.uid.slice(0, 4).toUpperCase()}`;
            const newProfile: UserProfile = {
              id: currentUser.uid,
              email: currentUser.email || 'biomed@synthetic-hospital.org',
              displayName: currentUser.displayName || 'Biomedical Technician',
              photoURL: currentUser.photoURL || '',
              techId: defaultTechId,
              facility: 'Synthetic Central Hospital',
              createdAt: now,
              updatedAt: now,
            };

            await setDoc(userDocRef, newProfile);
            setUserProfile(newProfile);
          }
        } catch (err) {
          console.error('Failed to load or initialize user profile:', err);
          handleFirestoreError(err, OperationType.GET, `users/${currentUser.uid}`);
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async () => {
    try {
      await loginWithGoogle();
    } catch (err) {
      console.error('Google Sign In Error:', err);
      throw err;
    }
  };

  const signOut = async () => {
    try {
      await firebaseLogout();
    } catch (err) {
      console.error('Sign Out Error:', err);
      throw err;
    }
  };

  const updateTechProfile = async (updates: { techId?: string; facility?: string; displayName?: string }) => {
    if (!user || !userProfile) return;
    try {
      const now = new Date().toISOString();
      const userDocRef = doc(db, 'users', user.uid);
      const updatedFields = {
        ...updates,
        updatedAt: now,
      };
      await updateDoc(userDocRef, updatedFields);
      setUserProfile((prev) => (prev ? { ...prev, ...updatedFields } : null));
    } catch (err) {
      console.error('Error updating technician profile:', err);
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        signIn,
        signOut,
        updateTechProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
