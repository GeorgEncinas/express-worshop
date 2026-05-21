const { EntitySchema } = require('typeorm');

module.exports = new EntitySchema({
    name: 'User',
    tableName: 'users',
    columns: {
        user_id: {
            primary: true,
            type: 'int',
            generated: true,
        },
        full_name: {
            type: 'varchar',
        },
        email: {
            type: 'varchar',
            unique: true,
        },
        password: {
            type: 'varchar',
        },
        created_at: {
            type: 'datetime',
            createDate: true,
        },
        updated_at: {
            type: 'datetime',
            updateDate: true,
        },
    },
    relations: {
        posts: {
            target: 'Post',
            type: 'one-to-many',
            inverseSide: 'author',
        },
    },
});
