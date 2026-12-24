# Testing instructions

Live app: https://trueload-for-hevy.vercel.app

## A. Without a Hevy account (about 2 minutes)
The app opens with made-up sample data.

1. **This week:** shows 3 workouts, 14,503 kg as logged and 18,898 kg true load. Three lifts are listed as better than the last four weeks: Bench Press, Leg Press and assisted Pull Up.
2. **Setup:** change the Leg Press empty weight from 75 to 100.
3. **This week:** true load is now 19,898 kg. As logged does not change.
4. **Muscles:** change any weekly target. The sets left update and the list reorders.
5. Select **kg** in the top bar to switch to lb.

Changes to sample data are not saved.

## B. With your Hevy account
1. Select **Connect Hevy**, sign in on hevy.com and approve read access.
2. **This week:** your workouts since Monday appear. With no workouts yet this week, the totals are zero.
3. **Setup:** enter your own bar and sled weights, and check which exercises use two dumbbells. Only exercises from your recent workouts are listed.
4. Reload the page: your settings and unit are kept in this browser.
5. **Setup > Disconnect Hevy** returns the app to sample data.

## Automated tests
    npm install
    npm test
