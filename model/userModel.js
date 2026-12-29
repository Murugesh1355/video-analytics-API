const pool = require("../config/db");

const userModel = {

    // EXISTING CRUD OPERATION
    userOperation: async (flag, userid, username, email, password) => {

        const result = await pool.query(
            `SELECT fn_user($1, $2, $3, $4, $5) AS data`,
            [flag, userid, username, email, password]
        );

        return result.rows[0].data;
    },

    // FIND USER USING GOOGLE ID
    findByGoogleId: async (googleid) => {

        const result = await pool.query(
            `SELECT userid, username, email, googleid
             FROM tbl_user
             WHERE googleid = $1`,
            [googleid]
        );

        return result.rows[0];
    },

    // FIND USER USING EMAIL
    findByEmail: async (email) => {

        const result = await pool.query(
            `SELECT userid, username, email, googleid
             FROM tbl_user
             WHERE email = $1`,
            [email]
        );

        return result.rows[0];
    },

    // LINK GOOGLE ID TO EXISTING USER
    linkGoogleId: async (email, googleid) => {

        const result = await pool.query(
            `UPDATE tbl_user
             SET googleid = $1
             WHERE email = $2 AND googleid IS NULL
             RETURNING userid, username, email, googleid`,
            [googleid, email]
        );

        return result.rows[0];
    },

    // CREATE NEW GOOGLE USER
    createGoogleUser: async (username, email, googleid) => {

        const result = await pool.query(
            `INSERT INTO tbl_user
             (username, email, googleid, password)
             VALUES ($1, $2, $3, NULL)
             RETURNING userid, username, email, googleid`,
            [username, email, googleid]
        );

        return result.rows[0];
    }

};

module.exports = userModel;