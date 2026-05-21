const { DataSource } = require('typeorm');
const User = require('./entities/user.entity');
const Post = require('./entities/post.entity');

const AppDataSource = new DataSource({
    type: 'sqlite',
    database: 'taller.db',
    entities: [User, Post],
    synchronize: true,
    logging: true,
});

module.exports = AppDataSource;
