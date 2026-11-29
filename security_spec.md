# Glyph Community Security Specification

## 1. Data Invariants
1. Every published `CommunityTheme` document MUST belong to an authenticated, email-verified user (`authorId == request.auth.uid`), with `likesCount == 0`, `installsCount == 0`, and server-enforced timestamps (`createdAt == request.time`, `updatedAt == request.time`) on creation.
2. No PII (`email`, `phone`, `address`) is ever stored on `communityThemes` or `likes`.
3. `authorId` and `createdAt` are immortal and can never be modified after creation.
4. `likesCount` on `communityThemes/{themeId}` can ONLY increment (`+1`) or decrement (`-1`) atomically inside a batch that simultaneously creates or deletes `communityThemes/{themeId}/likes/{request.auth.uid}`.
5. Only the theme's owner (`existing().authorId == request.auth.uid`) may edit theme content fields or delete the theme.
6. Any public `list` query on `communityThemes` MUST satisfy `resource.data.visibility == 'public'` directly in Firestore rules.
7. All strings, hex colors, enums, and numeric ranges are bounded to prevent 1MB DoS/resource-poisoning payloads and type confusion.

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Upload**: `create` on `/communityThemes/t1` with `request.auth == null`.
2. **Unverified Email Upload**: `create` on `/communityThemes/t1` with `request.auth.token.email_verified == false`.
3. **Author Spoofing**: `create` on `/communityThemes/t1` with `authorId: "someone-else"` while signed in as `user-a`.
4. **Inflated Initial Likes**: `create` on `/communityThemes/t1` with `likesCount: 9999`.
5. **Client Timestamp Forgery**: `create` on `/communityThemes/t1` with backdated `createdAt`.
6. **Shadow / Ghost Field Injection**: `create` or `update` with extra field `isFeatured: true`.
7. **ID Poisoning**: `create` on `/communityThemes/bad$id/with/spaces` or ID length > 128.
8. **Payload Exhaustion (Photo Blob Overflow)**: `create` with `wallpaperPhotoDataUrl` length > 260000 chars or `name` length > 48.
9. **Non-Owner Edit**: `user-b` attempting to update `name` or `wallpaperBaseHex` on `user-a`'s theme.
10. **Non-Owner Delete**: `user-b` attempting to delete `user-a`'s theme.
11. **Standalone Like Counter Tampering**: `update` incrementing `likesCount` without atomically creating `/likes/{uid}`, or jumping `likesCount` by `+5`.
12. **PII / Scraping Like List**: `user-b` trying to `list` `/communityThemes/t1/likes` or spoof `likes/{user-a}` doc.
