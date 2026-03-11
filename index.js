import { Client, GatewayIntentBits, EmbedBuilder, ActivityType, ChannelType, PermissionFlagsBits, StringSelectMenuBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import http from 'http';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
});

// Store users who can use no-prefix commands
const noPrefixUsers = new Set();

// Store embed builder data for each user
const embedBuilders = new Map();

// HTTP server
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.write("Discord bot running!");
  res.end();
}).listen(process.env.PORT || 5000);

let activityType = ActivityType.Streaming;

const updateRPC = () => {
  if (client.user) {
    client.user.setActivity('DiorNodes Best and Cheapest Hosting', {
      type: activityType,
      url: activityType === ActivityType.Streaming ? 'https://twitch.tv/diornodes' : undefined,
    });
  }
};

const toggleRPC = () => {
  activityType = activityType === ActivityType.Streaming ? ActivityType.Playing : ActivityType.Streaming;
  updateRPC();
  console.log(`RPC: ${activityType === ActivityType.Streaming ? 'Streaming' : 'Playing'}`);
};

// Commands with prefix (.) or no-prefix for authorized users
client.on('messageCreate', async (message) => {
  console.log(`[MESSAGE] ${message.author.tag} in ${message.guild.name}: "${message.content}"`);
  
  if (!message.guild) {
    console.log(`[SKIP] No guild found`);
    return;
  }
  
  if (message.author.bot) {
    console.log(`[SKIP] Author is a bot`);
    return;
  }

  let args, cmd;
  const hasNoPrefix = noPrefixUsers.has(message.author.id);
  console.log(`[CHECK] User ${message.author.id} has no-prefix access: ${hasNoPrefix}`);

  // Check for prefix or no-prefix authorization
  if (message.content.startsWith('.')) {
    console.log(`[PREFIX] Message starts with . - processing as command`);
    args = message.content.slice(1).split(/ +/);
    cmd = args.shift().toLowerCase();
    console.log(`[COMMAND] ${cmd} with args: [${args.join(', ')}]`);
  } else if (hasNoPrefix) {
    console.log(`[NO-PREFIX] User is authorized for no-prefix - processing`);
    args = message.content.split(/ +/);
    cmd = args.shift().toLowerCase();
    console.log(`[COMMAND] ${cmd} with args: [${args.join(', ')}]`);
  } else {
    console.log(`[SKIP] Message doesn't start with . and user not in no-prefix list`);
    return;
  }

  try {
    if (cmd === 'help') {
      console.log(`[EXECUTING] help command`);
      const embed = new EmbedBuilder()
        .setTitle('📚 DiorNodes Bot - Command List')
        .setDescription('Prefix: `.` (period) | Some users can use commands without prefix')
        .setColor('#3B82F6')
        .addFields(
          { 
            name: '📋 Ticket Commands',
            value: '`.panel create1` - Create support ticket panel\n`.panel` - Show panel URL\n`.close` - Close ticket\n`.delete` - Delete ticket\n`.rename <name>` - Rename ticket\n`.add @user` - Add user to ticket\n`.remove @user` - Remove user from ticket',
            inline: false 
          },
          { 
            name: '💰 Info Commands',
            value: '`.price` - Show hosting plans\n`.website` - Show website URL\n`.calc <expression>` - Simple math calculator',
            inline: false 
          },
          { 
            name: '⚙️ Utility Commands',
            value: '`.ping` - Check bot latency\n`.status <streaming|listening|watching>` - Change bot activity\n`.help` - Show this message',
            inline: false 
          },
          {
            name: '👤 User Permission Commands',
            value: '`.adduser @user` - Give user no-prefix access\n`.removeuser @user` - Remove no-prefix access\n`.noprefixusers` - List all no-prefix users',
            inline: false
          }
        )
        .setFooter({ text: 'DiorNodes Hosting • Best & Cheapest Hosting' });
      await message.reply({ embeds: [embed] });
      console.log(`[SUCCESS] help command sent`);
    }
    else if (cmd === 'adduser') {
      console.log(`[EXECUTING] adduser command`);
      const user = message.mentions.users.first();
      if (!user) {
        console.log(`[WARN] adduser: no user mentioned`);
        return message.reply('❌ Please mention a user: `.adduser @username`');
      }
      noPrefixUsers.add(user.id);
      console.log(`[SUCCESS] Added ${user.username} (${user.id}) to no-prefix users`);
      message.reply(`✅ ${user.username} can now use commands without prefix!`);
    }
    else if (cmd === 'removeuser') {
      console.log(`[EXECUTING] removeuser command`);
      const user = message.mentions.users.first();
      if (!user) {
        console.log(`[WARN] removeuser: no user mentioned`);
        return message.reply('❌ Please mention a user: `.removeuser @username`');
      }
      noPrefixUsers.delete(user.id);
      console.log(`[SUCCESS] Removed ${user.username} (${user.id}) from no-prefix users`);
      message.reply(`✅ ${user.username} can no longer use no-prefix commands`);
    }
    else if (cmd === 'noprefixusers') {
      console.log(`[EXECUTING] noprefixusers command`);
      if (noPrefixUsers.size === 0) {
        console.log(`[INFO] No no-prefix users`);
        return message.reply('ℹ️ No users have no-prefix access yet');
      }
      const userList = Array.from(noPrefixUsers).map(id => `<@${id}>`).join(', ');
      console.log(`[INFO] Listing ${noPrefixUsers.size} no-prefix users`);
      message.reply(`👤 Users with no-prefix access: ${userList}`);
    }
    else if (cmd === 'ping') {
      console.log(`[EXECUTING] ping command`);
      message.reply(`🏓 Pong! ${client.ws.ping}ms`);
      console.log(`[SUCCESS] ping command sent`);
    } 
    else if (cmd === 'panel' && args[0] === 'create1') {
      console.log(`[EXECUTING] panel create1 command`);
      // Ensure categories exist
      const categories = {};
      for (const catName of ['Billing Tickets', 'Support Tickets', 'Reward Tickets']) {
        console.log(`[INFO] Looking for category: ${catName}`);
        let cat = message.guild.channels.cache.find(ch => ch.name === catName && ch.isCategory?.());
        if (!cat) {
          console.log(`[INFO] Creating category: ${catName}`);
          try {
            cat = await message.guild.channels.create({ name: catName, type: ChannelType.GuildCategory });
            console.log(`[SUCCESS] Created category: ${catName}`);
          } catch (catError) {
            console.error(`[ERROR] Failed to create category ${catName}:`, catError.message);
            throw catError;
          }
        } else {
          console.log(`[INFO] Category already exists: ${catName}`);
        }
        categories[catName] = cat;
      }

      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('ticket_select')
        .setPlaceholder('Select ticket type...')
        .addOptions(
          { label: 'Billing', value: 'Billing', emoji: '💳' },
          { label: 'General Support / Help', value: 'General Support / Help', emoji: '💬' },
          { label: 'Reward Claim', value: 'Reward Claim', emoji: '🎁' }
        );

      const row = new ActionRowBuilder().addComponents(selectMenu);

      const embed = new EmbedBuilder()
        .setTitle('DiorNodes - Support Ticket')
        .setDescription('Please only open a ticket if necessary. Our support team will assist you as soon as possible.')
        .setColor('#3B82F6')
        .addFields(
          { name: '📋 Rules', value: '• Be patient\n• Answer thoroughly\n• Respect staff\n• One ticket per issue', inline: false },
          { name: '⏱️ Support Timing', value: '• Billing: 24/7\n• General: 8 AM - 10 PM UTC\n• Rewards: Business Hours', inline: false }
        )
        .setThumbnail('https://media.discordapp.net/attachments/1481189997825495060/1481214403297804381/favicon.png')
        .setImage('https://media.discordapp.net/attachments/1481189997825495060/1481234982923014238/image.png?ex=69b29313&is=69b14193&hm=f08ea757a33916627f3e9abcd7e40b8b7d89d3388b850ecdf01be760c94062b0&=&format=webp&quality=lossless&width=550&height=150')
        .setFooter({ text: 'DiorNodes Hosting • Best & Cheapest Hosting' });

      message.channel.send({ embeds: [embed], components: [row] });
      message.react('✅');
    }
    else if (cmd === 'panel') {
      message.reply('**DiorNodes Hosting Panel** - https://hosting.diornodes.com');
    }
    else if (cmd === 'price') {
      const embed = new EmbedBuilder()
        .setTitle('DiorNodes - Hosting Plans')
        .setColor('#3B82F6')
        .addFields(
          { name: 'Starter', value: '$2.99/month\n2GB RAM • 20GB SSD', inline: true },
          { name: 'Pro', value: '$5.99/month\n4GB RAM • 50GB SSD', inline: true },
          { name: 'Enterprise', value: '$9.99/month\n8GB RAM • 100GB SSD', inline: true }
        );
      message.reply({ embeds: [embed] });
    }
    else if (cmd === 'website') {
      message.reply('🌐 **DiorNodes Website** - https://diornodes.com');
    }
    else if (cmd === 'embed') {
      console.log(`[EXECUTING] embed command with args: [${args.join(', ')}]`);
      const subCmd = args[0]?.toLowerCase();

      if (!subCmd || subCmd === 'help') {
        const embedHelp = new EmbedBuilder()
          .setTitle('📝 Embed Maker Commands')
          .setDescription('Create custom embeds with these commands:')
          .setColor('#3B82F6')
          .addFields(
            { name: '`.embed start`', value: 'Start creating a new embed', inline: false },
            { name: '`.embed title <text>`', value: 'Set the embed title', inline: false },
            { name: '`.embed desc <text>`', value: 'Set the embed description', inline: false },
            { name: '`.embed color <hex>`', value: 'Set color (e.g., `3B82F6`)', inline: false },
            { name: '`.embed field <name> | <value>`', value: 'Add a field to the embed', inline: false },
            { name: '`.embed image <url>`', value: 'Set the embed image URL', inline: false },
            { name: '`.embed thumbnail <url>`', value: 'Set the embed thumbnail URL', inline: false },
            { name: '`.embed footer <text>`', value: 'Set the embed footer', inline: false },
            { name: '`.embed preview`', value: 'Preview the current embed', inline: false },
            { name: '`.embed send`', value: 'Send the embed to current channel', inline: false },
            { name: '`.embed cancel`', value: 'Cancel embed creation', inline: false }
          )
          .setFooter({ text: 'Use `.embed help` to see all commands' });
        return message.reply({ embeds: [embedHelp] });
      }

      if (subCmd === 'start') {
        embedBuilders.set(message.author.id, {
          title: '',
          description: '',
          color: '#3B82F6',
          fields: [],
          image: null,
          thumbnail: null,
          footer: ''
        });
        console.log(`[SUCCESS] Started embed builder for ${message.author.tag}`);
        message.reply('✅ **Embed creation started!** Use the embed commands to customize your embed. Use `.embed help` to see all commands.');
      }
      else if (subCmd === 'title') {
        const builder = embedBuilders.get(message.author.id);
        if (!builder) return message.reply('❌ Start with `.embed start` first');
        builder.title = args.slice(1).join(' ');
        console.log(`[SUCCESS] Set embed title: ${builder.title}`);
        message.react('✅');
      }
      else if (subCmd === 'desc') {
        const builder = embedBuilders.get(message.author.id);
        if (!builder) return message.reply('❌ Start with `.embed start` first');
        builder.description = args.slice(1).join(' ');
        console.log(`[SUCCESS] Set embed description`);
        message.react('✅');
      }
      else if (subCmd === 'color') {
        const builder = embedBuilders.get(message.author.id);
        if (!builder) return message.reply('❌ Start with `.embed start` first');
        const color = args[1];
        if (!color) return message.reply('❌ Please provide a hex color (e.g., `3B82F6`)');
        builder.color = '#' + color.replace('#', '');
        console.log(`[SUCCESS] Set embed color: ${builder.color}`);
        message.react('✅');
      }
      else if (subCmd === 'field') {
        const builder = embedBuilders.get(message.author.id);
        if (!builder) return message.reply('❌ Start with `.embed start` first');
        const fieldText = args.slice(1).join(' ');
        const [name, value] = fieldText.split('|').map(s => s.trim());
        if (!name || !value) return message.reply('❌ Format: `.embed field <name> | <value>`');
        builder.fields.push({ name, value, inline: false });
        console.log(`[SUCCESS] Added embed field: ${name}`);
        message.react('✅');
      }
      else if (subCmd === 'image') {
        const builder = embedBuilders.get(message.author.id);
        if (!builder) return message.reply('❌ Start with `.embed start` first');
        const url = args[1];
        if (!url) return message.reply('❌ Please provide an image URL');
        builder.image = url;
        console.log(`[SUCCESS] Set embed image`);
        message.react('✅');
      }
      else if (subCmd === 'thumbnail') {
        const builder = embedBuilders.get(message.author.id);
        if (!builder) return message.reply('❌ Start with `.embed start` first');
        const url = args[1];
        if (!url) return message.reply('❌ Please provide a thumbnail URL');
        builder.thumbnail = url;
        console.log(`[SUCCESS] Set embed thumbnail`);
        message.react('✅');
      }
      else if (subCmd === 'footer') {
        const builder = embedBuilders.get(message.author.id);
        if (!builder) return message.reply('❌ Start with `.embed start` first');
        builder.footer = args.slice(1).join(' ');
        console.log(`[SUCCESS] Set embed footer`);
        message.react('✅');
      }
      else if (subCmd === 'preview') {
        const builder = embedBuilders.get(message.author.id);
        if (!builder) return message.reply('❌ Start with `.embed start` first');
        const previewEmbed = new EmbedBuilder()
          .setTitle(builder.title || 'No Title Set')
          .setDescription(builder.description || 'No Description Set')
          .setColor(builder.color);
        
        if (builder.fields.length > 0) {
          previewEmbed.addFields(builder.fields);
        }
        if (builder.image) previewEmbed.setImage(builder.image);
        if (builder.thumbnail) previewEmbed.setThumbnail(builder.thumbnail);
        if (builder.footer) previewEmbed.setFooter({ text: builder.footer });

        console.log(`[SUCCESS] Showing embed preview`);
        message.reply({ embeds: [previewEmbed] });
      }
      else if (subCmd === 'send') {
        const builder = embedBuilders.get(message.author.id);
        if (!builder) return message.reply('❌ Start with `.embed start` first');
        
        const sendEmbed = new EmbedBuilder()
          .setTitle(builder.title || 'Embed')
          .setDescription(builder.description)
          .setColor(builder.color);
        
        if (builder.fields.length > 0) {
          sendEmbed.addFields(builder.fields);
        }
        if (builder.image) sendEmbed.setImage(builder.image);
        if (builder.thumbnail) sendEmbed.setThumbnail(builder.thumbnail);
        if (builder.footer) sendEmbed.setFooter({ text: builder.footer });

        message.channel.send({ embeds: [sendEmbed] });
        embedBuilders.delete(message.author.id);
        console.log(`[SUCCESS] Sent embed to channel`);
        message.react('✅');
      }
      else if (subCmd === 'cancel') {
        embedBuilders.delete(message.author.id);
        console.log(`[SUCCESS] Cancelled embed creation`);
        message.react('✅');
      }
    }
    else if (cmd === 'calc') {
      try {
        const expr = args.join(' ');
        // Use mathjs instead of eval for safety
        const math = await import('mathjs');
        const result = math.evaluate(expr);
        message.reply(`\`${expr}\` = **${result}**`);
      } catch (e) {
        console.error('Calc error:', e);
        message.reply('❌ Invalid math expression');
      }
    }
    else if (cmd === 'status') {
      const type = args[0]?.toLowerCase();
      if (type === 'streaming') activityType = ActivityType.Streaming;
      else if (type === 'listening') activityType = ActivityType.Listening;
      else if (type === 'watching') activityType = ActivityType.Watching;
      updateRPC();
      message.react('✅');
    }
    else if (cmd === 'close') {
      message.reply('Closing ticket...');
      setTimeout(() => message.channel.delete().catch(() => {}), 3000);
    }
    else if (cmd === 'delete') {
      message.reply('Deleting ticket...');
      setTimeout(() => message.channel.delete().catch(() => {}), 3000);
    }
    else if (cmd === 'rename') {
      const newName = args.join('-').toLowerCase();
      message.channel.setName(newName).catch(() => {});
      message.react('✅');
    }
    else if (cmd === 'add') {
      const user = message.mentions.users.first();
      if (user) {
        message.channel.permissionOverwrites.create(user, { ViewChannel: true, SendMessages: true });
        message.react('✅');
      }
    }
    else if (cmd === 'remove') {
      const user = message.mentions.users.first();
      if (user) {
        message.channel.permissionOverwrites.delete(user);
        message.react('✅');
      }
    }
    // Moderation commands
    else if (cmd === 'kick') {
      console.log(`[EXECUTING] kick command`);
      const target = message.mentions.users.first();
      const reason = args.slice(1).join(' ') || 'No reason provided';
      if (!target) return message.reply('❌ Please mention a user to kick');
      if (!message.member.permissions.has('KickMembers')) return message.reply('❌ You need Kick Members permission');
      const targetMember = await message.guild.members.fetch(target.id);
      await targetMember.kick(reason);
      message.reply(`✅ Kicked ${target.username} | Reason: ${reason}`);
      console.log(`[SUCCESS] Kicked ${target.tag}`);
    }
    else if (cmd === 'ban') {
      console.log(`[EXECUTING] ban command`);
      const target = message.mentions.users.first();
      const reason = args.slice(1).join(' ') || 'No reason provided';
      if (!target) return message.reply('❌ Please mention a user to ban');
      if (!message.member.permissions.has('BanMembers')) return message.reply('❌ You need Ban Members permission');
      await message.guild.members.ban(target, { reason });
      message.reply(`✅ Banned ${target.username} | Reason: ${reason}`);
      console.log(`[SUCCESS] Banned ${target.tag}`);
    }
    else if (cmd === 'mute') {
      console.log(`[EXECUTING] mute command`);
      const target = message.mentions.users.first();
      const duration = args[1];
      if (!target) return message.reply('❌ Please mention a user to mute');
      if (!message.member.permissions.has('ModerateMembersPermission')) return message.reply('❌ You need Moderate Members permission');
      const ms = parseInt(duration) * 1000 || 3600000; // Default 1 hour
      const targetMember = await message.guild.members.fetch(target.id);
      await targetMember.timeout(ms, 'Muted by moderator');
      message.reply(`✅ Muted ${target.username} for ${Math.ceil(ms/1000/60)} minutes`);
      console.log(`[SUCCESS] Muted ${target.tag}`);
    }
    else if (cmd === 'warn') {
      console.log(`[EXECUTING] warn command`);
      const target = message.mentions.users.first();
      const reason = args.slice(1).join(' ') || 'No reason provided';
      if (!target) return message.reply('❌ Please mention a user to warn');
      if (!message.member.permissions.has('ModerateMembers')) return message.reply('❌ You need Moderate Members permission');
      message.reply(`⚠️ **Warning issued to ${target.username}**\nReason: ${reason}\n(1st warning)`);
      await target.send(`⚠️ You have been warned in ${message.guild.name}\nReason: ${reason}`).catch(() => {});
      console.log(`[SUCCESS] Warned ${target.tag}`);
    }
    else if (cmd === 'unban') {
      console.log(`[EXECUTING] unban command`);
      const userId = args[0];
      if (!userId) return message.reply('❌ Please provide a user ID to unban');
      if (!message.member.permissions.has('BanMembers')) return message.reply('❌ You need Ban Members permission');
      await message.guild.bans.remove(userId);
      message.reply(`✅ User ${userId} has been unbanned`);
      console.log(`[SUCCESS] Unbanned user ${userId}`);
    }
    else if (cmd === 'modhelp') {
      const modEmbed = new EmbedBuilder()
        .setTitle('🛡️ Moderation Commands')
        .setColor('#FF5733')
        .addFields(
          { name: '`.kick @user <reason>`', value: 'Kick a user from server', inline: false },
          { name: '`.ban @user <reason>`', value: 'Ban a user from server', inline: false },
          { name: '`.mute @user <seconds>`', value: 'Mute a user (default: 1 hour)', inline: false },
          { name: '`.warn @user <reason>`', value: 'Warn a user', inline: false },
          { name: '`.unban <userId>`', value: 'Unban a user by ID', inline: false }
        )
        .setFooter({ text: 'Requires moderation permissions' });
      message.reply({ embeds: [modEmbed] });
    }
    else {
      console.log(`[UNKNOWN] Command "${cmd}" not recognized`);
    }
  } catch (error) {
    console.error(`[ERROR] Command "${cmd}" failed:`, error.message);
    console.error(`[STACK]`, error.stack);
    
    let errorMsg = '❌ An error occurred';
    
    // Better error messages
    if (error.message?.includes('Missing Permissions')) {
      errorMsg = '❌ **Bot Missing Permissions!**\n\nThe bot needs these permissions:\n• Manage Channels\n• Send Messages\n• Read Message History\n\nAsk a server admin to give the bot these permissions!';
    } else if (error.message?.includes('Missing Access')) {
      errorMsg = '❌ **Bot Missing Channel Access!**\n\nThe bot cannot access this channel. Check channel permissions!';
    } else if (error.message?.includes('Unknown Message')) {
      errorMsg = '❌ That message doesn\'t exist anymore';
    }
    
    message.reply(errorMsg).catch((err) => {
      console.error(`[REPLY_ERROR] Failed to send error message:`, err.message);
    });
  }
});

// Interactions
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isStringSelectMenu() || interaction.customId !== 'ticket_select') return;

  try {
    const type = interaction.values[0];
    const categoryMap = {
      'Billing': 'Billing Tickets',
      'General Support / Help': 'Support Tickets',
      'Reward Claim': 'Reward Tickets',
    };

    const imageMap = {
      'Billing': 'https://cdn.discordapp.com/attachments/1481189997825495060/1481237442496434358/image.png?ex=69b2955e&is=69b143de&hm=bde497050e15da837c2194c2d66401466357d43d170e14682627f960e99c28ac&',
      'General Support / Help': 'https://media.discordapp.net/attachments/1481189997825495060/1481236711525580983/image.png?ex=69b294b0&is=69b14330&hm=3d1b6672080076c855e9db93f98a8a11524779dc4a7a0c432ce262cce31b1df9&=&format=webp&quality=lossless',
      'Reward Claim': 'https://cdn.discordapp.com/attachments/1481189997825495060/1481237003642339541/image.png?ex=69b294f5&is=69b14375&hm=7abae534fd956f76187872994e680688b3e4785a9294a842ba767dddeec8f2fc&',
    };

    const descriptionMap = {
      'Billing': 'Thank you for choosing DiorNodes! Our billing team will assist you shortly. Please provide detailed information about your inquiry.',
      'General Support / Help': 'Welcome to support! Our support team is here to help you. Please describe your issue in detail.',
      'Reward Claim': 'Thank you for your loyalty! Our rewards team will verify and process your claim. Please provide necessary details.',
    };

    let category = interaction.guild.channels.cache.find(ch => ch.name === categoryMap[type] && ch.isCategory?.());
    if (!category) {
      category = await interaction.guild.channels.create({ name: categoryMap[type], type: ChannelType.GuildCategory });
    }

    const ticketName = `ticket-${interaction.user.username.toLowerCase()}`;
    const ticket = await interaction.guild.channels.create({
      name: ticketName,
      type: ChannelType.GuildText,
      parent: category,
      permissionOverwrites: [
        { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
        { id: interaction.guild.ownerId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
      ],
    });

    // Create ticket embed with category-specific image
    const ticketEmbed = new EmbedBuilder()
      .setTitle(`${type} - Ticket Created`)
      .setDescription(descriptionMap[type])
      .setColor('#3B82F6')
      .addFields({
        name: '👤 User',
        value: `<@${interaction.user.id}>`,
        inline: true
      },
      {
        name: '📂 Category',
        value: type,
        inline: true
      })
      .setImage(imageMap[type])
      .setFooter({ text: 'DiorNodes Hosting • Best & Cheapest Hosting' })
      .setTimestamp();

    // Create action buttons
    const closeButton = new ButtonBuilder()
      .setCustomId('close_ticket')
      .setLabel('Close Ticket')
      .setStyle(ButtonStyle.Secondary)
      .setEmoji('🔒');

    const deleteButton = new ButtonBuilder()
      .setCustomId('delete_ticket')
      .setLabel('Delete Ticket')
      .setStyle(ButtonStyle.Danger)
      .setEmoji('🗑️');

    const buttonRow = new ActionRowBuilder().addComponents(closeButton, deleteButton);

    await ticket.send({ embeds: [ticketEmbed], components: [buttonRow] });
    interaction.reply({ content: `✅ Ticket created: ${ticket}`, ephemeral: true });
  } catch (error) {
    console.error('Interaction error:', error);
    interaction.reply({ content: '❌ Error creating ticket', ephemeral: true }).catch(() => {});
  }

  // Handle button clicks for close and delete ticket
  if (interaction.isButton()) {
    if (interaction.customId === 'close_ticket') {
      console.log(`[BUTTON] Close ticket button pressed in ${interaction.channel.name}`);
      await interaction.reply({ content: '⏳ Closing ticket in 3 seconds...', ephemeral: true });
      setTimeout(() => {
        interaction.channel.delete().catch(err => {
          console.error('[ERROR] Failed to close ticket:', err.message);
        });
      }, 3000);
    } else if (interaction.customId === 'delete_ticket') {
      console.log(`[BUTTON] Delete ticket button pressed in ${interaction.channel.name}`);
      await interaction.reply({ content: '⏳ Deleting ticket in 3 seconds...', ephemeral: true });
      setTimeout(() => {
        interaction.channel.delete().catch(err => {
          console.error('[ERROR] Failed to delete ticket:', err.message);
        });
      }, 3000);
    }
  }
});

// Welcome message & Auto Role
client.on('guildMemberAdd', async (member) => {
  // Auto role assignment
  const autoRoleId = '1481173472070602842';
  try {
    const role = member.guild.roles.cache.get(autoRoleId);
    if (role) {
      await member.roles.add(role);
      console.log(`[AUTOROLE] Assigned role to ${member.user.tag}`);
    }
  } catch (error) {
    console.error('[AUTOROLE ERROR]', error.message);
  }

  // Welcome message
  const channel = member.guild.channels.cache.get('1481173506854224012');
  if (!channel?.isTextBased?.()) return;

  try {
    const embed = new EmbedBuilder()
      .setTitle('<:DiorNode:1481204754997579796> DiorNodes — Best & Cheapest Hosting')
      .setDescription('Power your servers with fast, reliable and affordable hosting.')
      .setColor('#3B82F6')
      .setThumbnail(member.user.displayAvatarURL({ size: 512 }))
      .addFields({
        name: '📋 Check these channels:',
        value: '💬 **General Chat** - https://discord.com/channels/1480054505872687357/1481173565662429287\n📜 **About Us** - https://discord.com/channels/1480054505872687357/1481210989104988200\n📢 **Announcements** - https://discord.com/channels/1480054505872687357/1481173521227972768\n🎟 **Support** - https://discord.com/channels/1480054505872687357/1481215883941642320',
        inline: false,
      })
      .setImage('https://media.discordapp.net/attachments/1481189997825495060/1481215314103373924/standard.gif')
      .setFooter({ text: 'DiorNodes Hosting • Best & Cheapest Hosting' })
      .setTimestamp();

    channel.send({ content: `⚡ Welcome <@${member.id}>! Enjoy the best and cheapest hosting!`, embeds: [embed] });
  } catch (error) {
    console.error('Welcome error:', error);
  }
});

client.on('ready', () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
  updateRPC();
  setInterval(toggleRPC, 1800000); // Toggle status every 30 minutes
});

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('❌ DISCORD_TOKEN not set');
  process.exit(1);
}

client.login(token).catch(err => console.error('Login error:', err));
