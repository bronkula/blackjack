define(function () {
    const StackCommand = function () {
        this.commands = [];
        this.currentCommand = false;
        this.timer = false;
    };
    StackCommand.prototype.addCmd = function (callback, delay) {
        this.commands.push({ callback, delay });
        if (this.timer === false) this.runCmd();
        return this;
    };
    StackCommand.prototype.insertCmd = function (callback, delay) {
        if (this.runningCommand !== false) {
            this.clearTimer();
            this.commands.push(this.runningCommand);
            this.runningCommand = false;
        }
        this.commands.push({ callback, delay });
        if (this.timer === false) this.runCmd();
        return this;
    };
    StackCommand.prototype.addCmds = function (callbacks) {
        this.commands.concat(callbacks);
        if (this.timer === false) this.runCmd();
    };
    StackCommand.prototype.delay = function (time) {
        return this.addCmd(function () {}, time);
    };
    StackCommand.prototype.pause = function (time) {
        this.clearTimer();
        return this.insertCmd(function () {}, time);
    };
    StackCommand.prototype.getCmd = function () {
        return this.commands.shift();
    };
    StackCommand.prototype.runCmd = function () {
        if (!this.commands.length) {
            this.timer = false;
            return;
        }
        this.runningCommand = this.getCmd();
        this.timer = setTimeout(() => {
            if (!this.runningCommand.callback) return;
            this.runningCommand.callback();
            this.runningCommand = false;
            this.runCmd();
        }, this.runningCommand.delay);
    };
    StackCommand.prototype.clearTimer = function () {
        clearTimeout(this.timer);
        this.timer = false;
    };
    StackCommand.prototype.reset = function () {
        this.clearTimer();
        this.commands = [];
        this.runningCommand = false;
    };

    return StackCommand;
});
