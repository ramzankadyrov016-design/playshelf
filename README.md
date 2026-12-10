# PlayShelf — игровая коллекция с отметками о прохождении (тема №3)

1. Firebase Console: создать проект → Authentication → Email/Password; Firestore Database → Create.
2. Rules → вставить `firestore.rules` → Publish (e-mail админа заменить на свой, так же в `js/firebase.js`).
3. Project settings → Web app → скопировать `firebaseConfig` в `js/firebase.js`.
4. Запуск: VS Code → Live Server (ES-модули не работают с file://).
5. Деплой: GitHub → Vercel/Netlify. Домен добавить в Authentication → Settings → Authorized domains.
