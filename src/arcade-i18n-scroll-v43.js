/* 한 폭의 그림·화첩 글(15개 언어, 2026-12-30). 표 순서: ko en ja zh-Hans zh-Hant es pt-BR | hi fr id vi th tr ru ar. 쓰는 법은 arcade-i18n-hue-v43.js 와 같다. 번역은 기계 번역이며 원어민 확인 전이다. */
(function(global){
  'use strict';
  var ROWS=[
    ['이 판의 그림','Your painting','この一戦の絵','这一局的画','這一局的畫','Tu pintura','Sua pintura','आपका चित्र','Votre peinture','Lukisanmu','Bức tranh của bạn','ภาพวาดของคุณ','Senin resmin','Ваша картина','لوحتك'],
    ['움직인 자취는 가지가, 되찾은 색은 꽃이 됩니다','Your path becomes the branch; the color you win back becomes its blossoms.','動いた跡は枝に、取り戻した色は花になります','走过的轨迹化作枝干，找回的色彩化作花朵','走過的軌跡化作枝幹，找回的色彩化作花朵','Tu recorrido se vuelve rama; el color recuperado, flores.','Seu caminho vira galho; a cor recuperada, flores.','आपका रास्ता डाली बनता है, लौटा हुआ रंग फूल।','Votre trajet devient branche, la couleur retrouvée des fleurs.','Jejakmu menjadi dahan, warna yang kembali menjadi bunga.','Đường bạn đi thành cành, sắc màu tìm lại thành hoa.','เส้นทางของคุณกลายเป็นกิ่ง สีที่ได้คืนมากลายเป็นดอกไม้','Geçtiğin yol dal olur, geri kazandığın renk çiçek.','Ваш путь становится ветвью, возвращённый цвет — цветами.','يصير مسارك غصنًا، واللون المستعاد أزهارًا.'],
    ['화첩에 걸림','Added to the album','画帖に飾られました','已收入画册','已收入畫冊','Añadida al álbum','Adicionada ao álbum','एल्बम में जोड़ा गया','Ajoutée à l’album','Masuk ke album','Đã treo vào tập tranh','เก็บเข้าสมุดภาพแล้ว','Albüme eklendi','Добавлена в альбом','أُضيفت إلى الألبوم'],
    ['이 스테이지 다시','Play this stage again','このステージをもう一度','再玩这一关','再玩這一關','Repetir esta fase','Jogar esta fase de novo','यह चरण फिर खेलें','Rejouer ce niveau','Main lagi stage ini','Chơi lại màn này','เล่นด่านนี้อีกครั้ง','Bu bölümü tekrar oyna','Пройти этап снова','إعادة هذه المرحلة'],
    ['그림 저장','Save image','絵を保存','保存图片','儲存圖片','Guardar imagen','Salvar imagem','चित्र सहेजें','Enregistrer l’image','Simpan gambar','Lưu ảnh','บันทึกภาพ','Resmi kaydet','Сохранить картину','حفظ الصورة'],
    ['그림 보내기','Share','絵を送る','分享图片','分享圖片','Compartir','Compartilhar','साझा करें','Partager','Bagikan','Chia sẻ','แชร์','Paylaş','Поделиться','مشاركة'],
    ['그림을 저장했습니다.','Image saved.','絵を保存しました。','图片已保存。','圖片已儲存。','Imagen guardada.','Imagem salva.','चित्र सहेजा गया।','Image enregistrée.','Gambar tersimpan.','Đã lưu ảnh.','บันทึกภาพแล้ว','Resim kaydedildi.','Картина сохранена.','تم حفظ الصورة.'],
    ['그림을 저장하지 못했습니다. 화면을 찍어 간직해 주세요.','Could not save the image. Please take a screenshot instead.','絵を保存できませんでした。スクリーンショットで残してください。','图片保存失败，请改用截图保存。','圖片儲存失敗，請改用截圖保存。','No se pudo guardar. Haz una captura de pantalla.','Não foi possível salvar. Faça uma captura de tela.','चित्र सहेजा नहीं जा सका। कृपया स्क्रीनशॉट लें।','Échec de l’enregistrement. Faites plutôt une capture d’écran.','Gagal menyimpan. Silakan ambil tangkapan layar.','Không lưu được ảnh. Hãy chụp màn hình.','บันทึกภาพไม่สำเร็จ โปรดจับภาพหน้าจอแทน','Resim kaydedilemedi. Lütfen ekran görüntüsü al.','Не удалось сохранить. Сделайте снимок экрана.','تعذّر حفظ الصورة. التقط صورة للشاشة بدلًا من ذلك.'],
    ['화첩','Album','画帖','画册','畫冊','Álbum','Álbum','एल्बम','Album','Album','Tập tranh','สมุดภาพ','Albüm','Альбом','الألبوم'],
    ['스테이지를 깰 때마다 그 판의 그림이 남습니다. 더 활짝 핀 그림이 자리를 차지합니다.','Each stage you clear leaves a painting. The one in fuller bloom keeps its place.','ステージをクリアするたびに絵が残ります。より咲きほこった絵が飾られます。','每通过一关都会留下一幅画，开得更盛的那幅会被收藏。','每通過一關都會留下一幅畫，開得更盛的那幅會被收藏。','Cada fase superada deja una pintura. Se conserva la más florecida.','Cada fase vencida deixa uma pintura. Fica a mais florida.','हर जीता चरण एक चित्र छोड़ता है। सबसे खिला चित्र रखा जाता है।','Chaque niveau terminé laisse une peinture. La plus fleurie est conservée.','Setiap stage yang selesai meninggalkan lukisan. Yang paling mekar disimpan.','Mỗi màn vượt qua để lại một bức tranh. Bức nở rộ hơn được giữ lại.','ทุกด่านที่ผ่านจะเหลือภาพวาดไว้ ภาพที่บานกว่าจะถูกเก็บไว้','Geçtiğin her bölüm bir resim bırakır. Daha çok çiçek açan saklanır.','Каждый пройденный этап оставляет картину. Хранится самая цветущая.','كل مرحلة تجتازها تترك لوحة، وتبقى الأكثر إزهارًا.'],
    ['만개 {n}','Blooms {n}','満開 {n}','盛开 {n}','盛開 {n}','Floraciones {n}','Florações {n}','खिलना {n}','Éclosions {n}','Mekar {n}','Nở rộ {n}','เบ่งบาน {n}','Çiçeklenme {n}','Цветений {n}','إزهار {n}']
  ];
  var LATE=['hi','fr','id','vi','th','tr','ru','ar'];
  var menus=global.HapilLocaleMenus=global.HapilLocaleMenus||[],extra=global.HapilLocaleExtra=global.HapilLocaleExtra||{};
  ROWS.forEach(function(row){
    menus.push(row.slice(0,7));
    LATE.forEach(function(code,i){var pack=code==='hi'&&global.HapilLocaleHi||(extra[code]=extra[code]||{});(pack.text=pack.text||{})[row[0]]=row[7+i];});
  });
  global.HapilScrollWords={rows:ROWS};
})(typeof window!=='undefined'?window:globalThis);
