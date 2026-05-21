const { EntitySchema } = require('typeorm');

module.exports = new EntitySchema({
    name: 'Post',
    tableName: 'posts',
    columns: {
        post_id: {
            primary: true,
            type: 'int',
            generated: true,
        },
        title: {
            type: 'varchar',
        },
        content: {
            type: 'text',
        },
        author_id: {
            type: 'int',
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
        author: {
            target: 'User',
            type: 'many-to-one',
            joinColumn: { name: 'author_id' },
            onDelete: 'CASCADE',
        },
    },
});
