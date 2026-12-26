# Personagens do ChatToon

Personagens personalizados para o [ChatToon](https://github.com/ruscher/ChatToon),
o coapresentador 3D de lives. Cada arquivo `.js` desta coleção é um personagem
completo: uma classe que estende `Character` (de `rig.js`) e pode ser usada no
mesmo formato dos personagens que já vêm no ChatToon.

## Como usar

1. Abra o ChatToon e vá em **Personagens › Personagem personalizado**
   (recurso do PR ruscher/ChatToon#14).
2. Abra o arquivo do personagem desejado nesta página, copie todo o código e
   cole no campo do ChatToon.
3. Dê um nome ao personagem, escolha a voz e a personalidade inicial e clique
   em **Salvar e colocar no ar**.

> ⚠️ **Cuidado com código de terceiros.** Código de personagem é um programa
> que roda no seu computador, dentro do overlay. Só cole código de quem você
> confia totalmente — o mesmo cuidado de instalar um programa da internet.
> Na dúvida, peça para a pessoa compartilhar como pull request, para o código
> poder ser revisado antes.

## Personagens

| Prévia | Arquivo | Personagem | Destaques |
|---|---|---|---|
| <img src="imagens/zebra.png" width="90" alt="Zebra"> | [`zebra.js`](zebra.js) | Zebra quadrúpede em pé | Listras, focinho escuro, corpo apoiado no chão e gestos de pant, wag e tilt |
| <img src="imagens/leao.png" width="90" alt="Leão"> | [`leao.js`](leao.js) | Leão fofinho de juba-nuvem | Cabeça grande, orelhas redondas, bochechas rosadas e gestos de roar, wag e tilt |
| <img src="imagens/caocartola.png" width="90" alt="Lobinho de cartola"> | [`caocartola.js`](caocartola.js) | Lobinho sentado de cartola | Aparência elegante, cartola com faixa dourada e animações de rabo, orelhas, patas e fala |
| <img src="imagens/capivara.png" width="90" alt="Capivara"> | [`capivara.js`](capivara.js) | Capivara fofinha sentada no chão | Focinho quadrado escuro, corpo rechonchudo e gestos de chill, earWiggle e tilt |
| <img src="imagens/araraazul.png" width="90" alt="Arara-azul"> | [`araraazul.js`](araraazul.js) | Arara-azul | Corpo no chão e bico articulado de duas mandíbulas |
| <img src="imagens/macaco.png" width="90" alt="Macaco"> | [`macaco.js`](macaco.js) | Macaco fofinho apoiado no chão | Cabeça grande, orelhas redondas e bochechas rosadas |
| <img src="imagens/robo.png" width="90" alt="Robôzinho"> | [`robo.js`](robo.js) | Robôzinho de bancada | Cabeça redonda, olhos enormes e barriga-medidor |
| <img src="imagens/roboquadrado.png" width="90" alt="Robôzinho quadrado"> | [`roboquadrado.js`](roboquadrado.js) | Robôzinho de bancada de cabeça retangular | Cabeça quadradinha de cantos arredondados, rostinho-tela e barriga-medidor |
| <img src="imagens/tubarao.png" width="90" alt="Tubarão"> | [`tubarao.js`](tubarao.js) | Tubarão fofinho nadando no ar | Boca articulada com dentinhos, cauda em meia-lua e gestos de swim, chomp e tilt |
| <img src="imagens/tucano.png" width="90" alt="Tucano"> | [`tucano.js`](tucano.js) | Tucano de bico grande empoleirado | Bico laranja enorme que abre ao falar, garganta branca e gestos de flap, hop e tilt |
| <img src="imagens/pinguim.png" width="90" alt="Pinguim de óculos"> | [`pinguim.js`](pinguim.js) | Pinguim de óculos | Estrutura do Tux com óculos redondos de armação escura |
| <img src="imagens/vaquinhabranca.png" width="90" alt="Vaquinha Branca"> | [`vaquinhabranca.js`](vaquinhabranca.js) | Vaquinha Branca fofinha sentada | Focinho rosa, chifres curtos, coleira vermelha com sino dourado que balança e gestos de moo, earFlop e bellShake |
| <img src="imagens/oncajaguar.png" width="90" alt="Onça-pintada Amazônica"> | [`oncajaguar.js`](oncajaguar.js) | Onça-pintada Amazônica | Pelagem dourada com rosetas pintadas, colar de miçangas coloridas com pingente dourado, rabo longo com anéis e gestos de roar, earTwitch e pawRaise |

## Criando o seu

1. Copie um dos arquivos como ponto de partida.
2. Troque formas, cores, proporções e animações.
3. Mantenha a exportação da classe principal e a integração com `Character`,
   `rig.js` e as APIs usadas pelo personagem base.
4. Compartilhe o resultado por pull request ou publique no seu próprio
   repositório.

Ao enviar um personagem novo, inclua na tabela acima o nome do arquivo, uma
descrição curta e seus principais gestos.

---

Mantido por Pedro Bezerra ([@pedro-tj](https://github.com/pedro-tj)).
Visite o canal [youtube.com/@pedro_bezerra](https://youtube.com/@pedro_bezerra).
