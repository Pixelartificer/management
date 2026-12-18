// import { createSlice } from '@reduxjs/toolkit'


// export const activeuserSlice = createSlice({
//   name: 'activeuser',
//   initialState: {
//     value:  localStorage.getItem("activeuser") ? JSON.parse(localStorage.getItem("activeuser")) : null
//   },
//   reducers: {
//     activeuser: (state, action) => {
//       state.value = action.payload
//       console.log(state.value)
//       console.log(action.payload)
//     },
//   }
// })

// export const { activeuser } = activeuserSlice.actions

// export default activeuserSlice.reducer

import { createSlice } from "@reduxjs/toolkit";

export const activeuserSlice = createSlice({
  name: "activeuser",

  initialState: {
    value: null,
    loading: true,
  },

  reducers: {
    activeuser: (state, action) => {
      const user = action.payload;

      state.value = user
        ? {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            emailVerified: user.emailVerified,
          }
        : null;

      state.loading = false;
    },
  },
});

export const { activeuser } = activeuserSlice.actions;

export default activeuserSlice.reducer;