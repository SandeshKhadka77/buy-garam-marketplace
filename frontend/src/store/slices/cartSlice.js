import { createSlice } from '@reduxjs/toolkit';
import { SHIPPING_CHARGE } from '../../utils/index.js';

// 
const load = () => {
  try { return JSON.parse(localStorage.getItem('pg_cart') || '{}'); }
  catch { return {}; }
};

// Helper function to persist cart data in browser local storage for session persistence across refreshes
const save = (state) => {
  localStorage.setItem('pg_cart', JSON.stringify({ items: state.items }));
};

const calcTotals = (items, shippingAddress = null) => {
  // 1. Calculate raw subtotals directly mathematically: Price * Quantity
  const itemsPrice = items.reduce((s, i) => s + i.price * i.qty, 0);
  
  // 2. Default to flat rate static shipping logic first (handled in /utils/index.js)
  let shippingPrice = itemsPrice > 0 ? SHIPPING_CHARGE : 0;

  // 3. Override shipping calculation if they selected an address with custom quoted shipping fees (like rural delivery)
  if (itemsPrice > 0 && shippingAddress?.quotedShippingFee !== undefined && shippingAddress?.quotedShippingFee !== null) {
    shippingPrice = Number(shippingAddress.quotedShippingFee || 0);
  }

  // 4. Send back a clean object of total calculations to apply immediately to Redux State
  return { itemsPrice, shippingPrice, totalPrice: itemsPrice + shippingPrice };
};

// We boot up standard cart variables explicitly to avoid undefined React breaks in checkout pages
const initialState = {
  items: load().items || [],
  shippingAddress: null,
  ...calcTotals(load().items || [], null), // Initial calculations inject: itemsPrice, shippingPrice, totalPrice
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
  
  
    addItem(state, { payload }) {
      const idx = state.items.findIndex((i) => i._id === payload._id);
      if (idx >= 0) {
        // Condition 1: Item already exists. Never allow cart quantity to exceed current stock.
        state.items[idx].qty = Math.min(state.items[idx].qty + payload.qty, payload.countInStock);
      } else {
        // Condition 2: Brand new item into the cart
        state.items.push({ ...payload });
      }
      
      // Update our math immediately, so the navbar icon updates instantly
      Object.assign(state, calcTotals(state.items, state.shippingAddress));
      
      // Persist only cart items; totals are recalculated on load.
      save(state);
    },
    
   // Removes an item from the cart entirely based on its unique product ID. Used by the "Remove" button in the CartPage overlay.
    removeItem(state, { payload }) {
      state.items = state.items.filter((i) => i._id !== payload);
      Object.assign(state, calcTotals(state.items, state.shippingAddress));
      save(state);
    },
    
   // Updates the quantity of a specific cart item based on its unique product ID and the new desired quantity. Used by the quantity selector in the CartPage overlay.
    setQty(state, { payload: { id, qty } }) {
      const item = state.items.find((i) => i._id === id);
      if (item) item.qty = qty;
      Object.assign(state, calcTotals(state.items, state.shippingAddress));
      save(state);
    },
    
    // Saves the shipping address details entered by the user during checkout. 
    saveAddress(state, { payload }) {
      state.shippingAddress = payload;
      // Shipping can dramatically alter calc totals. Re-calculate immediately!
      Object.assign(state, calcTotals(state.items, state.shippingAddress));
    },
    savePaymentMethod(state, { payload }) {
      state.paymentMethod = payload;
    },
    
    // Clears the entire cart state, including items, shipping address, and totals. 
    clearCart(state) {
      state.items = [];
      state.shippingAddress = null;
      Object.assign(state, calcTotals([], null));
      localStorage.removeItem('pg_cart'); // Cleans out the local cookie cleanly
    },
  },
});

export const { addItem, removeItem, setQty, saveAddress, savePaymentMethod, clearCart } = cartSlice.actions;
export default cartSlice.reducer;

