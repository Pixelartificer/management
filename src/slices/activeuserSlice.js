import { createSlice } from '@reduxjs/toolkit'


export const activeuserSlice = createSlice({
  name: 'activeuser',
  initialState: {
    value:  localStorage.getItem("activeuser") ? JSON.parse(localStorage.getItem("activeuser")) : null
  },
  reducers: {
    activeuser: (state, action) => {
      state.value = action.payload
      console.log(state.value)
      console.log(action.payload)
    },
  }
})

export const { activeuser } = activeuserSlice.actions

export default activeuserSlice.reducer