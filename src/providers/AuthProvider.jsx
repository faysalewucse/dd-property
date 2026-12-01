import React, { useContext, useEffect } from "react";
import { useState } from "react";
import axios from "axios";
import "../firebase";
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
} from "firebase/auth";
import { Triangle } from "react-loader-spinner";

const AuthContext = React.createContext();

export function useAuth() {
  return useContext(AuthContext);
}

const auth = getAuth();

export function AuthProvider({ children }) {
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  // TODO1: remove setLoading function
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);

      if (user) {
        const apiUrl = import.meta.env.VITE_BASE_API_URL;
        try {
          // Exchange a verified Firebase ID token for the API's access token.
          const idToken = await user.getIdToken();
          const { data } = await axios.post(`${apiUrl}/jwt`, { idToken });
          localStorage.setItem("access_token", data.token);
          const authHeaders = {
            headers: { Authorization: `Bearer ${data.token}` },
          };

          // getUsersData from Database if not found save to database
          const { data: userData } = await axios.get(
            `${apiUrl}/users/${encodeURIComponent(user.email)}`,
            authHeaders
          );
          if (userData) {
            setCurrentUser(userData);
          } else {
            const newUser = {
              name: user.displayName,
              email: user.email,
              photoURL: user.photoURL,
              address: "",
              gender: "",
              phoneNumber: "",
            };
            const response = await axios.post(
              `${apiUrl}/user`,
              newUser,
              authHeaders
            );
            if (response.status === 200) {
              setCurrentUser({ ...newUser, role: "student" });
            }
          }
        } catch (error) {
          console.error("Failed to sync user with server", error);
        }
      } else {
        localStorage.removeItem("access_token");
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  //signup function
  async function signup(email, password, username) {
    await createUserWithEmailAndPassword(auth, email, password);

    // updateProfile
    await updateUserProfile(username);

    const user = auth.currentUser;

    setCurrentUser({ ...user });
  }

  async function updateUserProfile(username) {
    await updateProfile(auth.currentUser, {
      displayName: username,
    });
  }

  //login function
  function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  // signin with google
  async function googleSignIn() {
    const googleAuthProvider = new GoogleAuthProvider();
    return signInWithPopup(auth, googleAuthProvider);
  }

  //logout function
  function logout() {
    return signOut(auth);
  }

  function resetPassword(email) {
    sendPasswordResetEmail(auth, email);
  }

  const value = {
    currentUser,
    loading,
    setLoading,
    signup,
    login,
    logout,
    googleSignIn,
    updateUserProfile,
    resetPassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading ? (
        children
      ) : (
        <div className="flex items-center justify-center min-h-screen">
          <Triangle
            height="80"
            width="80"
            color="red"
            ariaLabel="triangle-loading"
            visible={true}
          />
        </div>
      )}
    </AuthContext.Provider>
  );
}
