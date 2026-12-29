const express = require("express");

const router = express.Router();

const userController = require("../controller/userController");

router.post("/signup", userController.signup);

router.post("/login", userController.login);
router.post("/google-login", userController.googleLogin);

router.put("/update/:userid", userController.updateUser);

router.delete("/delete/:userid", userController.deleteUser);

module.exports = router;