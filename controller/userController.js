const userModel = require("../model/userModel");
const bcrypt = require("bcrypt");

// SIGNUP
exports.signup = async (req, res) => {
    try {
        const { username, email, password, confirmPassword } = req.body;

        if (!username || !email || !password || !confirmPassword) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                message: "Password does not match"
            });
        }

        const passwordPattern =
            /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[!@#$%^&*]).{8,}$/;

        if (!passwordPattern.test(password)) {
            return res.status(400).json({
                message: "Invalid Password!"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await userModel.userOperation(
            "I",
            null,
            username,
            email,
            hashedPassword
        );

        return res.status(201).json({
            message: "Signup Successful",
            data: result
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        console.log(error);

        return res.status(500).json({
            message: "Signup Failed"
        });
    }
};


// LOGIN
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password required"
            });
        }

        const result = await userModel.userOperation(
            "S",
            null,
            null,
            email,
            null
        );

        if (!result) {
            return res.status(401).json({
                message: "Invalid Email or Password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            result.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid Email or Password"
            });
        }

        return res.status(200).json({
            message: "Login Successful",
            data: {
                userid: result.userid,
                username: result.username,
                email: result.email
            }
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Login Failed"
        });
    }
};


// UPDATE
exports.updateUser = async (req, res) => {
    try {
        const { userid } = req.params;
        const { username, email, password } = req.body;

        let hashedPassword = null;

        if (password) {
            const passwordPattern =
                /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[!@#$%^&*]).{8,}$/;

            if (!passwordPattern.test(password)) {
                return res.status(400).json({
                    message: "Invalid Password!"
                });
            }

            hashedPassword = await bcrypt.hash(password, 10);
        }

        const result = await userModel.userOperation(
            "U",
            userid,
            username || null,
            email || null,
            hashedPassword
        );

        if (!result) {
            return res.status(404).json({
                message: "User Not Found"
            });
        }

        return res.status(200).json({
            message: "Update Successful",
            data: result
        });

    } catch (error) {
        console.log(error);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        return res.status(500).json({
            message: "Update Failed"
        });
    }
};


// DELETE
exports.deleteUser = async (req, res) => {
    try {
        const { userid } = req.params;

        const result = await userModel.userOperation(
            "D",
            userid,
            null,
            null,
            null
        );

        if (!result) {
            return res.status(404).json({
                message: "User Not Found"
            });
        }

        return res.status(200).json({
            message: "Delete Successful",
            data: result
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Delete Failed"
        });
    }
};
const { OAuth2Client } = require("google-auth-library");

const googleClient = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID
);
// GOOGLE LOGIN
exports.googleLogin = async (req, res) => {
    try {
        const { credential } = req.body;

        if (!credential) {
            return res.status(400).json({
                message: "Google credential required"
            });
        }

        // Verify Google token
        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        const googleid = payload.sub;
        const email = payload.email;
        const username = payload.name;

        if (!payload.email_verified) {
            return res.status(401).json({
                message: "Google email not verified"
            });
        }

        // Check Google ID
        let user = await userModel.findByGoogleId(googleid);

        // Check existing email
        if (!user) {
            user = await userModel.findByEmail(email);

            if (user) {
                if (user.googleid && user.googleid !== googleid) {
                    return res.status(409).json({
                        message: "This email is linked to another Google account"
                    });
                }

                if (!user.googleid) {
                    user = await userModel.linkGoogleId(email, googleid);
                }
            }
        }

        // Create new Google user
        if (!user) {
            user = await userModel.createGoogleUser(
                username,
                email,
                googleid
            );
        }

        return res.status(200).json({
            message: "Google Login Successful",
            data: {
                userid: user.userid,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.log("Google Login Error:", error);

        return res.status(401).json({
            message: "Google Login Failed"
        });
    }
};