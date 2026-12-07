/* Письмо в финале (stops/finale.js). Пока всё null — показывается только текст письма.
   Когда Владислав сделает фото письма от руки и запишет голос начала письма (Остановки\Финал\):
   - фото: скопировать сюда как letter.jpg (≤1080 px, ≤300 КБ) и написать photo: 'media/final/letter.jpg';
   - голос: положить letter-voice.ogg и letter-voice.mp3, написать voice: 'media/final/letter-voice',
     dur: <секунд>, words: [ ['слово', начало_сек, конец_сек], ... ] (формат как в media/jan/words.js). */
window.LETTER_MEDIA = { photo: null, voice: null, dur: null, words: null };
