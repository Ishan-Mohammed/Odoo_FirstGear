/* Owner screens share one period (today / week / month). It is remembered for the tab. */
let p = 'month';
try { p = sessionStorage.getItem('fg_operiod') || 'month'; } catch (e) { /* ignore */ }
export const period = () => p;
export const setPeriod = (v) => { p = v; try { sessionStorage.setItem('fg_operiod', v); } catch (e) { /* ignore */ } };
export const LABEL = { today: 'Today', week: 'This week', month: 'This month' };
export const SHORT = { today: 'today', week: 'this week', month: 'this month' };
