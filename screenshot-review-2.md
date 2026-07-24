# Screenshot Review 2

## Issues Found:
1. **Home page**: Has a ghost/duplicate text overlay behind the main content - the text "Smart Timetable Optimizer" and "Get Started" button appear both centered and in the background with faded opacity. This is a CSS layering issue.
2. **Dashboard**: Shows spinner - likely auth loading state. Need to check if it's a loading issue or a data issue.
3. **Generator**: Shows spinner - same auth loading issue.
4. **Analytics**: Shows spinner - same auth loading issue.
5. **Reports**: Shows spinner - same auth loading issue.
6. **Faculty page**: Looks great - proper empty state with "No faculty members yet" message.
7. **Batches page**: Looks great - proper empty state.
8. **Rooms page**: Looks great - proper empty state.

## Key Fix Needed:
- The home page has a duplicate/ghost text overlay issue - need to check the Home.tsx for duplicate rendering
- The Dashboard/Generator/Analytics/Reports pages show spinners because they use `protectedProcedure` and the auth check is still loading. Need to check if the AppLayout is properly handling auth.
