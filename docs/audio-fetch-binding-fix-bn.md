# Audio transport-এর receiver-binding repair

## ব্যবহারকারীর রিপোর্ট যা প্রমাণ করে

Build `index-qHvc0sDE.js`, audio-start-এর 550 ms পরে `transport / network-failed`, কোনো HTTP status নেই। Client file read ও decoder ফিরেছে, এরপর fetch invocation অথবা network/browser-policy স্তরে ব্যর্থতা হয়েছে। Report থেকে native exception মুছে গিয়েছিল; তাই ঠিক কোন exception ফোনে হয়েছিল বা request সার্ভারে পৌঁছেছিল কি না নিশ্চিত করা যায় না।

## আলাদা করে পাওয়া নির্দিষ্ট কোড bug

`uploadChatAudio` default dependencies-এ `fetch: globalThis.fetch` রাখলেও পরে `deps.fetch(...)` ডাকছিল। ফলে JavaScript receiver হতো dependency object, global Window/Worker নয়। [Web IDL operation rules](https://webidl.spec.whatwg.org/#es-operations) অনুযায়ী interface method-এর receiver পরীক্ষা TypeError দিতে পারে।

Native receiver check অনুকরণ করা নতুন regression test পুরোনো কোডে `network-failed` দিয়ে fail করেছে; পুরোনো catch ভুল invocation-কেও network error হিসেবে লুকিয়ে ফেলত। Fixed code `deps.fetch.call(globalThis, ...)` দেয়। Same controlled test পাস; default-dependency path + actual own WAV decoding-সহ আলাদা test-ও পাস। এটি Node-এ simulated receiver validation; real Chrome/Android test নয়।

ভবিষ্যতে known `TypeError: Illegal invocation` এলে কেবল fixed `fetch-invocation-failed` code export হবে—raw message, filename, recording, URL বা credential নয়। সাধারণ network/policy failure এখনও `network-failed`; কোনো browser security policy শিথিল করা হয়নি।

## পরিবেশে যা যাচাই হয়েছে

Laptop loopback এবং existing Tailscale host-এ `/api/auth/me` 200 ও unauthenticated `/api/brain/audio` POST 401। Production account-এর password/cookie পড়া বা authenticated production audio submission হয়নি। Browser inventory খালি; Computer Use দিয়ে real browser reproduction সম্ভব হয়নি। ফোনে binding bug-ই original failure-এর কারণ ছিল—এ দাবি এখনও অনুমান, নতুন mobile retry প্রয়োজন।

Frontend-only promotion, previous index backup ও old hashed assets অক্ষত। Server restart, brain model training, memories/document changes বা neural mechanism পরিবর্তন এই repair-এ নেই। আগের biological gaps বন্ধ হয়নি।
