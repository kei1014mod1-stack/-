import 'dotenv/config';
import http from 'node:http';
import dns from 'node:dns';
import {
  Client,
  GatewayIntentBits,
  PermissionFlagsBits,
  REST,
  Routes,
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags,
} from 'discord.js';

if (typeof dns.setDefaultResultOrder === 'function') {
  dns.setDefaultResultOrder('ipv4first');
}

const TOKEN = String(process.env.DISCORD_TOKEN || '').trim();
const CLIENT_ID = String(process.env.CLIENT_ID || '').trim();
const PORT = Number(process.env.PORT || 10000);

const GAS_WEBAPP_URL = String(process.env.GAS_WEBAPP_URL || '').trim();
const SYNC_TOKEN = String(process.env.SYNC_TOKEN || '').trim();
const BLOXLINK_API_KEY = String(process.env.BLOXLINK_API_KEY || '').trim();
const SYNC_ADMIN_ROLE_ID = String(process.env.SYNC_ADMIN_ROLE_ID || '').trim();
const SYNC_LOG_CHANNEL_ID = String(process.env.SYNC_LOG_CHANNEL_ID || '').trim();

const COLORS = {
  neutral: 0x1e293b,
  active: 0x0f766e,
  invincible: 0x7c3aed,
  lose: 0x991b1b,
  sync: 0x00bcd4,
};

// Render 用ヘルスチェック
http
  .createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('OK');
  })
  .listen(PORT, '0.0.0.0', () => {
    console.log(`Health server listening on port ${PORT}`);
  });

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

// チャンネルごとのゲーム状態
const games = new Map();

// 全五十音＋濁音・半濁音カバーの最強内蔵辞書
const CORE_WORDS = [
  // あ行
  'あいすくりーむ', 'あめりか', 'あるばむ', 'あひる', 'あぷり', 'あさがお', 'あんてな', 'あーる',
  'いるか', 'いちご', 'いす', 'いんたーねっと', 'いべんと', 'いりょう', 'いんくるーど',
  'うさぎ', 'うちゅう', 'うみ', 'ういんどうず', 'うぉーたー', 'うるとら', 'ういるす',
  'えいご', 'えんぴつ', 'えねるぎー', 'えれべーたー', 'えあこん', 'えめらるど', 'えーる',
  'おれんじ', 'おんがく', 'おーとばい', 'おりんぴっく', 'おむらいす', 'おーばーほーる',
  // か行
  'かめら', 'かれーらいす', 'かばん', 'かみなり', 'かぷせる', 'かるて', 'かーにばる',
  'きりん', 'きーぼーど', 'きゃべつ', 'きんぎょ', 'きっず', 'きゃんでぃ', 'きろめーとる',
  'くるま', 'くっきー', 'くらうど', 'くりすます', 'くいず', 'くらぶ', 'くーらー',
  'けーき', 'けいたいでんわ', 'けしごむ', 'けんびきょう', 'けーぶる', 'けんさ',
  'こーひー', 'こんぴゅーたー', 'こあら', 'こすもす', 'こんとろーらー', 'こーど',
  // さ行
  'さくら', 'さっかー', 'さんどいっち', 'さーばー', 'さいれん', 'さんぷる',
  'しんかんせん', 'しすてむ', 'しりとり', 'しるばー', 'しゃつ', 'しぐなる',
  'すいか', 'すまほ', 'すたじあむ', 'すけじゅーる', 'すぴーかー', 'すくりぷと',
  'せかい', 'せんぷうき', 'せきゅりてぃ', 'せんたー', 'せるふ', 'せーぶ',
  'そら', 'そふと', 'そーらー', 'そしきてき', 'そけっと', 'そーす',
  // た行
  'たいよう', 'たくしー', 'たおる', 'たぶれっと', 'たいまー', 'たーみなる',
  'ちきゅう', 'ちょこれーと', 'ちーむ', 'ちけっと', 'ちゃーと', 'ちぇっく',
  'つき', 'つりー', 'つーる', 'つうしん', 'つみき', 'つあー',
  'てれび', 'てーぶる', 'てすと', 'てんき', 'てくのろじー', 'てーぷ',
  'とけい', 'とまと', 'とらっく', 'とれーにんぐ', 'とろふぃー', 'とんねる',
  // な行
  'なつやすみ', 'ないふ', 'なんばー', 'なびげーしょん', 'なちゅらる',
  'にじ', 'にゅーす', 'にんじん', 'にっと', 'にっくねーむ',
  'ぬいぐるみ', 'ぬーどる', 'ぬりえ', 'ぬま',
  'ねこ', 'ねっとわーく', 'ねくたい', 'ねおん', 'ねっと',
  'のーと', 'のりもの', 'のいず', 'のーまる',
  // は行
  'はなび', 'はんばーがー', 'はーど', 'はいぶりっど', 'はんどる',
  'ひこうき', 'ひまわり', 'ひーろー', 'ひみつ', 'ひんと',
  'ふじさん', 'ふるーつ', 'ふぉと', 'ふらっぐ', 'ふぃるたー', 'ふぁいる',
  'へりこぷたー', 'へっどほん', 'へるめっと', 'へっだー',
  'ほし', 'ほてる', 'ほーむぺーじ', 'ほわいと', 'ほーす',
  // ま行
  'まくら', 'まいく', 'まんが', 'まっぷ', 'ますく', 'まにゅある',
  'みずうみ', 'みるく', 'みゅーじっく', 'みっしょん', 'みらー',
  'むしめがね', 'むせん', 'むーびー', 'むりょう',
  'めがね', 'めろでぃ', 'めも', 'めんてなんす', 'めーる',
  'もり', 'もにたー', 'もでる', 'もばいる', 'もーど',
  // や行
  'やきゅう', 'やま', 'やさい', 'やじるし', 'やね',
  'ゆき', 'ゆめ', 'ゆにっと', 'ゆーざー', 'ゆびわ',
  'よぞら', 'よーぐると', 'よやく', 'よーろっぱ',
  // ら行
  'らいおん', 'らじお', 'らーめん', 'らいと', 'らんきんぐ', 'らべる',
  'りんご', 'りすと', 'りもこん', 'りあくと', 'りーだー', 'りばーす',
  'るびー', 'るーる', 'るーと', 'るーぷ', 'るっくす',
  'れもん', 'れこーど', 'れーだー', 'れべる', 'れぽーと', 'れんず',
  'ろぼっと', 'ろけっと', 'ろぐ', 'ろーる', 'ろっく',
  // わ行
  'わいふぁい', 'わーるど', 'わくちん', 'わいやれす', 'わっふる',
  // 濁音・半濁音
  'がらす', 'がいど', 'がぞう', 'がむ', 'がれーじ', 'がーど',
  'ぎたー', 'ぎんが', 'ぎふと', 'ぎあ', 'ぎゃらりー',
  'ぐらふ', 'ぐるーぷ', 'ぐろーばる', 'ぐっず', 'ぐりっど',
  'げーむ', 'げすと', 'げんご', 'げーと', 'げんば',
  'ごりら', 'ごるふ', 'ごーる', 'ごーすと', 'ごむ',
  'ざっし', 'ざひょう', 'ざいりょう', 'ざんぞう',
  'じしゃく', 'じどうしゃ', 'じしょ', 'じんこう', 'じぇっと',
  'ずかん', 'ずーむ', 'ずけい', 'ずのう',
  'ぜろ', 'ぜりー', 'ぜんこく', 'ぜっぺき',
  'ぞう', 'ぞーん', 'ぞうふく',
  'だいやもんど', 'だんす', 'だうんろーど', 'だぶる', 'だーく',
  'ぢから', 'ぢめん', 'ぢゃんぷ',
  'づくえ', 'づな', 'づつう',
  'でーた', 'でんしゃ', 'でざいん', 'でばいす', 'でじたる',
  'どらごん', 'どあ', 'どらいぶ', 'どりる', 'どめいん',
  'ばなな', 'ばいく', 'ばってりー', 'ばっくあっぷ', 'ばらんす',
  'びでお', 'びる', 'びーむ', 'びじゅある', 'びっと',
  'ぶろっく', 'ぶるー', 'ぶらうざ', 'ぶーすと', 'ぶりっじ',
  'べると', 'べーす', 'べんち', 'べすと', 'べっど',
  'ぼーる', 'ぼたん', 'ぼいす', 'ぼーど', 'ぼっくす',
  'ぱそこん', 'ぱんだ', 'ぱねる', 'ぱすわーど', 'ぱーつ',
  'ぴあの', 'ぴざ', 'ぴんく', 'ぴくせる', 'ぴーく',
  'ぷりん', 'ぷろぐらむ', 'ぷれいやー', 'ぷーる', 'ぷろじぇくと',
  'ぺんぎん', 'ぺーじ', 'ぺいんと', 'ぺあ', 'ぺだる',
  'ぽけっと', 'ぽいんと', 'ぽーたる', 'ぽすと', 'ぽんぷ',
];

const HARD_ENDINGS = new Map([
  ['る', 10],
  ['ぷ', 10],
  ['づ', 10],
  ['ぢ', 10],
  ['ぽ', 9],
  ['ぺ', 9],
  ['ぴ', 8],
  ['ぱ', 8],
  ['ず', 7],
  ['ぞ', 7],
  ['ぜ', 7],
  ['ば', 6],
  ['ぶ', 6],
  ['ぼ', 6],
  ['ら', 5],
  ['り', 5],
  ['れ', 5],
  ['ろ', 5],
]);

const SMALL_TO_LARGE = {
  ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お',
  っ: 'つ', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', ゎ: 'わ',
};

function toHiragana(str) {
  return String(str || '')
    .trim()
    .replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

function normalizeKanaOnly(raw) {
  const hira = toHiragana(raw).replace(/\s+/g, '');
  if (!/^[ぁ-んー]+$/.test(hira)) return null;
  if (hira.length < 2) return null;
  return hira;
}

function getFirstChar(word) {
  const ch = word[0];
  return SMALL_TO_LARGE[ch] || ch;
}

function getLastChar(word) {
  let idx = word.length - 1;
  while (idx >= 0 && word[idx] === 'ー') {
    idx--;
  }
  if (idx < 0) return null;
  const ch = word[idx];
  return SMALL_TO_LARGE[ch] || ch;
}

async function searchWikipediaCandidates(startChar) {
  const candidates = new Set();
  const queries = [startChar, `${startChar}あ`, `${startChar}い`, `${startChar}う`, `${startChar}か`, `${startChar}す`];
  const pickedQuery = queries[Math.floor(Math.random() * queries.length)];

  try {
    const url = `https://ja.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
      pickedQuery
    )}&limit=30&namespace=0&format=json`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'InvincibleShiritoriBot/1.0' },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const titles = Array.isArray(data?.[1]) ? data[1] : [];

    for (const title of titles) {
      const cleaned = title.replace(/\s*\(.*?\)\s*/g, '').trim();
      const norm = normalizeKanaOnly(cleaned);
      if (!norm) continue;
      if (getFirstChar(norm) !== startChar) continue;
      if (getLastChar(norm) === 'ん') continue;
      if (norm.length >= 2 && norm.length <= 14) {
        candidates.add(norm);
      }
    }
  } catch {
    // ignore
  }

  return Array.from(candidates);
}

async function verifyWordExists(word) {
  if (CORE_WORDS.includes(word)) return true;

  const katakana = word.replace(/[\u3041-\u3096]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) + 0x60)
  );

  for (const term of [word, katakana]) {
    try {
      const url = `https://ja.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        term
      )}&srlimit=3&format=json`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'InvincibleShiritoriBot/1.0' },
      });
      if (!res.ok) continue;
      const data = await res.json();
      const hits = data?.query?.search || [];
      if (hits.length > 0) return true;
    } catch {
      return true;
    }
  }
  return false;
}

async function pickBotWord(startChar, usedWords, mode) {
  let pool = CORE_WORDS.filter(
    (w) => getFirstChar(w) === startChar && getLastChar(w) !== 'ん' && !usedWords.has(w)
  );

  if (pool.length < 3 || Math.random() < 0.45) {
    const wikiWords = await searchWikipediaCandidates(startChar);
    for (const w of wikiWords) {
      if (!usedWords.has(w) && !pool.includes(w)) {
        pool.push(w);
      }
    }
  }

  if (pool.length === 0) return null;

  if (mode === 'invincible') {
    pool.sort((a, b) => {
      const scoreA = HARD_ENDINGS.get(getLastChar(a)) || 0;
      const scoreB = HARD_ENDINGS.get(getLastChar(b)) || 0;
      return scoreB - scoreA;
    });
    const topScore = HARD_ENDINGS.get(getLastChar(pool[0])) || 0;
    const topGroup = pool.filter((w) => (HARD_ENDINGS.get(getLastChar(w)) || 0) === topScore);
    return topGroup[Math.floor(Math.random() * topGroup.length)];
  }

  return pool[Math.floor(Math.random() * pool.length)];
}

// --- Bloxlink / Roblox 連携 ---
async function fetchBloxlinkRobloxId(guildId, userId) {
  if (!BLOXLINK_API_KEY) return '';
  try {
    const res = await fetch(
      `https://api.blox.link/v4/public/guilds/${guildId}/discord-to-roblox/${userId}`,
      { headers: { Authorization: BLOXLINK_API_KEY } }
    );
    if (!res.ok) return '';
    const data = await res.json();
    const id = data?.robloxID ?? data?.resolved?.robloxId ?? '';
    return id ? String(id) : '';
  } catch {
    return '';
  }
}

async function fetchRobloxUsername(robloxId) {
  if (!robloxId) return '';
  try {
    const res = await fetch(`https://users.roblox.com/v1/users/${robloxId}`);
    if (!res.ok) return '';
    const data = await res.json();
    return data?.name ? String(data.name) : '';
  } catch {
    return '';
  }
}

async function syncGuildMembersToGas(guild) {
  if (!GAS_WEBAPP_URL) {
    throw new Error('GAS_WEBAPP_URL が環境変数に設定されていません。');
  }

  await guild.members.fetch();

  const humanMembers = Array.from(
    guild.members.cache
      .filter((m) => !m.user.bot)
      .sort((a, b) => b.roles.highest.position - a.roles.highest.position)
      .values()
  );

  const concurrency = 5;
  const membersPayload = [];
  let robloxLinkedCount = 0;

  for (let i = 0; i < humanMembers.length; i += concurrency) {
    const chunk = humanMembers.slice(i, i + concurrency);
    const chunkResults = await Promise.all(
      chunk.map(async (member) => {
        const roles = member.roles.cache
          .filter((r) => r.id !== guild.id)
          .sort((a, b) => b.position - a.position)
          .map((r) => r.name);

        const robloxId = await fetchBloxlinkRobloxId(guild.id, member.id);
        const robloxName = await fetchRobloxUsername(robloxId);
        if (robloxName) robloxLinkedCount++;

        return {
          discordId: member.id,
          discordName: member.user.username,
          displayName: member.displayName,
          primaryRole: roles[0] || 'なし',
          roles: roles.join(', '),
          robloxId,
          robloxName,
        };
      })
    );
    membersPayload.push(...chunkResults);
  }

  const res = await fetch(GAS_WEBAPP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: SYNC_TOKEN,
      guildId: guild.id,
      guildName: guild.name,
      syncedAt: new Date().toISOString(),
      members: membersPayload,
    }),
  });

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`GAS応答のJSON解析に失敗しました (${res.status}): ${text.slice(0, 200)}`);
  }

  if (!res.ok || !json.ok) {
    throw new Error(`GAS同期エラー: ${json.error || res.status}`);
  }

  return {
    ...json,
    totalHumans: humanMembers.length,
    robloxLinkedCount,
  };
}

function canRunSync(interaction) {
  if (SYNC_ADMIN_ROLE_ID) {
    return Boolean(interaction.member?.roles?.cache?.has(SYNC_ADMIN_ROLE_ID));
  }
  return Boolean(interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild));
}

const commands = [
  new SlashCommandBuilder()
    .setName('shiritori')
    .setDescription('無敵しりとりBotの操作')
    .addSubcommand((sub) =>
      sub
        .setName('start')
        .setDescription('このチャンネルでしりとりを開始します')
        .addStringOption((opt) =>
          opt
            .setName('mode')
            .setDescription('難易度モード（既定: 無敵）')
            .addChoices(
              { name: '無敵（る攻め・難読優先＋Wiki無限語彙）', value: 'invincible' },
              { name: '通常（標準ラリー＋Wiki無限語彙）', value: 'normal' }
            )
            .setRequired(false)
        )
    )
    .addSubcommand((sub) =>
      sub.setName('status').setDescription('現在のしりとり進行状況を確認します')
    )
    .addSubcommand((sub) =>
      sub.setName('stop').setDescription('現在のしりとりを終了・リセットします')
    ),
  new SlashCommandBuilder()
    .setName('sync-members')
    .setDescription('サーバーメンバー（Bot除外）・ロール・Roblox情報をスプレッドシートへ同期します')
    .addStringOption((opt) =>
      opt
        .setName('guild_id')
        .setDescription('対象サーバーID（省略時は現在のサーバー）')
        .setRequired(false)
    ),
].map((c) => c.toJSON());

async function registerCommands() {
  if (!TOKEN || !CLIENT_ID) return;
  try {
    const rest = new REST({ version: '10' }).setToken(TOKEN);
    await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
    console.log('Commands registered (shiritori, sync-members).');
  } catch (err) {
    console.error('Command registration error:', err);
  }
}

client.once('clientReady', async () => {
  console.log(`Logged in as ${client.user.tag}`);
  await registerCommands();
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'sync-members') {
    if (!canRunSync(interaction)) {
      await interaction.reply({
        content: 'このコマンドを実行する権限がありません。',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const targetGuildId = interaction.options.getString('guild_id')?.trim() || interaction.guildId;
      const targetGuild = await client.guilds.fetch(targetGuildId);
      const result = await syncGuildMembersToGas(targetGuild);

      const embed = new EmbedBuilder()
        .setTitle('MEMBER SYNC // COMPLETE')
        .setColor(COLORS.sync)
        .addFields(
          { name: '対象サーバー', value: `${targetGuild.name} (\`${targetGuild.id}\`)`, inline: false },
          { name: '取得人数（Bot除外）', value: `\`${result.totalHumans}\``, inline: true },
          { name: 'Roblox連携取得数', value: `\`${result.robloxLinkedCount}\``, inline: true },
          { name: '新規追加 / 更新', value: `\`+${result.added ?? 0}\` / \`${result.updated ?? 0}\``, inline: true }
        )
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });

      if (SYNC_LOG_CHANNEL_ID) {
        try {
          const logChannel = await client.channels.fetch(SYNC_LOG_CHANNEL_ID);
          if (logChannel?.isTextBased()) {
            await logChannel.send({ embeds: [embed] });
          }
        } catch {
          // ログチャンネル送信失敗は無視
        }
      }
    } catch (err) {
      await interaction.editReply({
        content: `同期に失敗しました: \`${err?.message || String(err)}\``,
      });
    }
    return;
  }

  if (interaction.commandName !== 'shiritori') return;

  const sub = interaction.options.getSubcommand();
  const channelId = interaction.channelId;

  if (sub === 'start') {
    const mode = interaction.options.getString('mode') || 'invincible';
    const firstWord = 'しりとり';
    const nextChar = getLastChar(firstWord);
    const usedWords = new Set([firstWord]);

    games.set(channelId, {
      active: true,
      mode,
      usedWords,
      lastChar: nextChar,
      turnCount: 1,
      lastWord: firstWord,
    });

    const embed = new EmbedBuilder()
      .setTitle(mode === 'invincible' ? 'SHIRITORI // INVINCIBLE MODE' : 'SHIRITORI // NORMAL MODE')
      .setColor(mode === 'invincible' ? COLORS.invincible : COLORS.active)
      .setDescription(
        [
          `Botの最初の単語： **\`${firstWord}\`**`,
          `次の頭文字： **\`${nextChar}\`**`,
          '',
          '※ ひらがな・カタカナのみでチャットにそのまま送信してください。',
        ].join('\n')
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  } else if (sub === 'status') {
    const state = games.get(channelId);
    if (!state || !state.active) {
      await interaction.reply({
        content: '現在このチャンネルで進行中のしりとりはありません。`/shiritori start` で開始できます。',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle('SHIRITORI // STATUS')
      .setColor(COLORS.neutral)
      .addFields(
        { name: 'モード', value: `\`${state.mode === 'invincible' ? '無敵' : '通常'}\``, inline: true },
        { name: 'ラリー数', value: `\`${state.turnCount} ターン\``, inline: true },
        { name: '次の頭文字', value: `\`${state.lastChar}\``, inline: true },
        { name: '直前の単語', value: `\`${state.lastWord}\``, inline: false }
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  } else if (sub === 'stop') {
    const state = games.get(channelId);
    const turns = state?.turnCount || 0;
    games.delete(channelId);
    await interaction.reply({
      content: `しりとりを終了しました（記録: \`${turns}\` ターン）。`,
    });
  }
});

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;

  const state = games.get(message.channelId);
  if (!state || !state.active) return;

  const word = normalizeKanaOnly(message.content);
  if (!word) return;

  const firstChar = getFirstChar(word);
  if (firstChar !== state.lastChar) {
    await message.reply({
      content: `頭文字が違います。次は **\`${state.lastChar}\`** から始まる言葉を出してください。`,
    });
    return;
  }

  if (state.usedWords.has(word)) {
    games.delete(message.channelId);
    const embed = new EmbedBuilder()
      .setTitle('GAME OVER // DUPLICATE WORD')
      .setColor(COLORS.lose)
      .setDescription(
        `${message.author} の敗北です。\n\`${word}\` はすでに使用されています。（記録: \`${state.turnCount}\` ターン）`
      )
      .setTimestamp();
    await message.reply({ embeds: [embed] });
    return;
  }

  const endChar = getLastChar(word);
  if (!endChar || endChar === 'ん') {
    games.delete(message.channelId);
    const embed = new EmbedBuilder()
      .setTitle('GAME OVER // ENDED WITH "ん"')
      .setColor(COLORS.lose)
      .setDescription(
        `${message.author} の敗北です。\n\`${word}\` は「ん」で終わっています。（記録: \`${state.turnCount}\` ターン）`
      )
      .setTimestamp();
    await message.reply({ embeds: [embed] });
    return;
  }

  const exists = await verifyWordExists(word);
  if (!exists) {
    await message.reply({
      content: `\`${word}\` は辞書・Wikipediaで確認できませんでした。別の実在する言葉を出してください。`,
    });
    return;
  }

  state.usedWords.add(word);
  state.turnCount += 1;

  const botWord = await pickBotWord(endChar, state.usedWords, state.mode);
  if (!botWord) {
    games.delete(message.channelId);
    const embed = new EmbedBuilder()
      .setTitle('VICTORY // BOT SURRENDER')
      .setColor(COLORS.active)
      .setDescription(
        `${message.author} の勝利です！\`${endChar}\` から始まる語彙が尽きました。（記録: \`${state.turnCount}\` ターン）`
      )
      .setTimestamp();
    await message.reply({ embeds: [embed] });
    return;
  }

  const nextChar = getLastChar(botWord);
  state.usedWords.add(botWord);
  state.turnCount += 1;
  state.lastWord = botWord;
  state.lastChar = nextChar;

  const isHardAttack = state.mode === 'invincible' && (HARD_ENDINGS.get(nextChar) || 0) >= 8;

  const embed = new EmbedBuilder()
    .setColor(state.mode === 'invincible' ? COLORS.invincible : COLORS.active)
    .setDescription(
      [
        `あなた： \`${word}\``,
        `Bot： **\`${botWord}\`**${isHardAttack ? ' `[攻め]`' : ''}`,
        '',
        `次の頭文字： **\`${nextChar}\`** ｜ ラリー： \`${state.turnCount}\``,
      ].join('\n')
    );

  await message.reply({ embeds: [embed] });
});

client.login(TOKEN).catch((err) => {
  console.error('Discord login failed:', err);
});
